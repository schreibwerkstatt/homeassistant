"""Entities the server no longer reports: repair issue and its fix."""

from __future__ import annotations

import copy
from datetime import timedelta
from typing import Any
from unittest.mock import AsyncMock, MagicMock, patch

from freezegun.api import FrozenDateTimeFactory

from custom_components.schreibwerkstatt.const import DOMAIN
from custom_components.schreibwerkstatt.entity import find_device
from custom_components.schreibwerkstatt.orphans import issue_id
from homeassistant.components.repairs import repairs_flow_manager
from homeassistant.core import HomeAssistant
from homeassistant.data_entry_flow import FlowResultType
from homeassistant.helpers import device_registry as dr, entity_registry as er, issue_registry as ir
from homeassistant.setup import async_setup_component

from .conftest import INSTANCE

BEN = "ben@example.com"
BY_TYPE = f"{INSTANCE}_sw_cost_usd_by_type_total|source=job|type=lektorat"
ANNA = "anna@example.com"


def _without(doc: dict[str, Any], *users: str, metrics: tuple[str, ...] = ()) -> dict[str, Any]:
    doc = copy.deepcopy(doc)
    for metric in doc["metrics"]:
        if metric["name"] in metrics:
            metric["samples"] = []
        metric["samples"] = [s for s in metric["samples"] if s.get("labels", {}).get("user") not in users]
    return doc


async def _poll(hass: HomeAssistant, entry) -> None:
    await entry.runtime_data.async_refresh()
    await hass.async_block_till_done()


async def test_gone_user_raises_issue_after_a_week_and_fix_deletes(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
    mock_metrics: AsyncMock,
    metrics_doc: dict[str, Any],
    config_entry,
) -> None:
    assert await async_setup_component(hass, "repairs", {})
    config_entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(config_entry.entry_id)
    await hass.async_block_till_done()
    entities = er.async_get(hass)
    ben = entities.async_get_entity_id("sensor", DOMAIN, f"{INSTANCE}_sw_user_books|user={BEN}")
    assert ben
    issues = ir.async_get(hass)
    key = issue_id(config_entry.entry_id)

    mock_metrics.return_value = _without(metrics_doc, BEN)
    await _poll(hass, config_entry)
    assert hass.states.get(ben).state == "unavailable"
    assert issues.async_get_issue(DOMAIN, key) is None  # could be back tomorrow

    freezer.tick(timedelta(days=8))
    await _poll(hass, config_entry)
    issue = issues.async_get_issue(DOMAIN, key)
    assert issue is not None
    assert ben in issue.translation_placeholders["entities"]
    assert "sw_chars" not in issue.translation_placeholders["entities"]

    manager = repairs_flow_manager(hass)
    result = await manager.async_init(DOMAIN, data={"issue_id": key})
    assert result["step_id"] == "confirm"
    result = await manager.async_configure(result["flow_id"], {})
    assert result["type"] is FlowResultType.CREATE_ENTRY

    assert entities.async_get(ben) is None
    assert issues.async_get_issue(DOMAIN, key) is None
    # Ben's device had nothing left; Anna's keeps hers.
    devices = dr.async_get(hass)
    assert find_device(devices, config_entry.runtime_data, (DOMAIN, f"{INSTANCE}_user_{BEN}")) is None
    assert find_device(devices, config_entry.runtime_data, (DOMAIN, f"{INSTANCE}_user_anna@example.com"))
    assert entities.async_get_entity_id("sensor", DOMAIN, f"{INSTANCE}_sw_chars")


async def test_back_before_a_week_clears(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
    mock_metrics: AsyncMock,
    metrics_doc: dict[str, Any],
    config_entry,
) -> None:
    config_entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(config_entry.entry_id)
    await hass.async_block_till_done()
    store = config_entry.runtime_data.store

    mock_metrics.return_value = _without(metrics_doc, BEN)
    await _poll(hass, config_entry)
    assert store.missing

    freezer.tick(timedelta(days=3))
    mock_metrics.return_value = metrics_doc
    await _poll(hass, config_entry)
    assert not store.missing

    freezer.tick(timedelta(days=5))
    await _poll(hass, config_entry)
    assert ir.async_get(hass).async_get_issue(DOMAIN, issue_id(config_entry.entry_id)) is None


async def test_fix_deletes_only_what_was_shown_and_is_still_gone(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
    mock_metrics: AsyncMock,
    metrics_doc: dict[str, Any],
    config_entry,
) -> None:
    assert await async_setup_component(hass, "repairs", {})
    config_entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(config_entry.entry_id)
    await hass.async_block_till_done()
    entities = er.async_get(hass)
    ben = entities.async_get_entity_id("sensor", DOMAIN, f"{INSTANCE}_sw_user_books|user={BEN}")
    anna = entities.async_get_entity_id("sensor", DOMAIN, f"{INSTANCE}_sw_user_books|user={ANNA}")
    key = issue_id(config_entry.entry_id)

    mock_metrics.return_value = _without(metrics_doc, BEN)
    await _poll(hass, config_entry)
    freezer.tick(timedelta(days=2))
    mock_metrics.return_value = _without(metrics_doc, BEN, ANNA)
    await _poll(hass, config_entry)
    freezer.tick(timedelta(days=6))
    await _poll(hass, config_entry)

    manager = repairs_flow_manager(hass)
    result = await manager.async_init(DOMAIN, data={"issue_id": key})
    assert ben in result["description_placeholders"]["entities"]
    assert anna not in result["description_placeholders"]["entities"]  # gone for 6 days only

    # While the dialog is open Anna's week is over: she was not in the list, so she stays.
    freezer.tick(timedelta(days=2))
    await _poll(hass, config_entry)
    result = await manager.async_configure(result["flow_id"], {})
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert entities.async_get(ben) is None
    assert entities.async_get(anna) is not None


async def test_fix_clears_long_term_statistics(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
    mock_metrics: AsyncMock,
    metrics_doc: dict[str, Any],
    config_entry,
) -> None:
    """Deleting "with history" takes the statistics too, or they stay behind orphaned."""
    assert await async_setup_component(hass, "repairs", {})
    config_entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(config_entry.entry_id)
    await hass.async_block_till_done()
    ben = er.async_get(hass).async_get_entity_id("sensor", DOMAIN, f"{INSTANCE}_sw_user_books|user={BEN}")
    key = issue_id(config_entry.entry_id)

    mock_metrics.return_value = _without(metrics_doc, BEN)
    await _poll(hass, config_entry)
    freezer.tick(timedelta(days=8))
    await _poll(hass, config_entry)

    recorder = MagicMock()
    hass.config.components.add("recorder")
    with patch("custom_components.schreibwerkstatt.orphans.get_instance", return_value=recorder):
        manager = repairs_flow_manager(hass)
        result = await manager.async_init(DOMAIN, data={"issue_id": key})
        shown = result["description_placeholders"]["entities"]
        await manager.async_configure(result["flow_id"], {})

    cleared = recorder.async_clear_statistics.call_args.args[0]
    assert ben in cleared
    assert all(f"- {e}" in shown for e in cleared)


async def test_never_enabled_entities_go_without_an_issue(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
    mock_metrics: AsyncMock,
    metrics_doc: dict[str, Any],
    config_entry,
) -> None:
    """Disabled by the integration, never enabled: no history, nothing to ask about."""
    config_entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(config_entry.entry_id)
    await hass.async_block_till_done()
    entities = er.async_get(hass)
    unused = entities.async_get_entity_id("sensor", DOMAIN, BY_TYPE)
    assert entities.async_get(unused).disabled_by is er.RegistryEntryDisabler.INTEGRATION
    key = issue_id(config_entry.entry_id)

    mock_metrics.return_value = _without(metrics_doc, metrics=("sw_cost_usd_by_type_total",))
    await _poll(hass, config_entry)
    freezer.tick(timedelta(days=6))
    await _poll(hass, config_entry)
    assert entities.async_get(unused) is not None  # could still come back

    freezer.tick(timedelta(days=2))
    await _poll(hass, config_entry)
    assert entities.async_get(unused) is None
    assert ir.async_get(hass).async_get_issue(DOMAIN, key) is None
    assert not config_entry.runtime_data.store.missing

    # Reported again: the entity is back, disabled as before.
    mock_metrics.return_value = metrics_doc
    await _poll(hass, config_entry)
    again = entities.async_get_entity_id("sensor", DOMAIN, BY_TYPE)
    assert again is not None
    assert entities.async_get(again).disabled_by is er.RegistryEntryDisabler.INTEGRATION


async def test_enabled_by_user_is_still_asked_about(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
    mock_metrics: AsyncMock,
    metrics_doc: dict[str, Any],
    config_entry,
) -> None:
    config_entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(config_entry.entry_id)
    await hass.async_block_till_done()
    entities = er.async_get(hass)
    sensor = entities.async_get_entity_id("sensor", DOMAIN, BY_TYPE)
    entities.async_update_entity(sensor, disabled_by=None)
    await hass.async_block_till_done()

    mock_metrics.return_value = _without(metrics_doc, metrics=("sw_cost_usd_by_type_total",))
    await _poll(hass, config_entry)
    freezer.tick(timedelta(days=8))
    await _poll(hass, config_entry)
    assert entities.async_get(sensor) is not None
    issue = ir.async_get(hass).async_get_issue(DOMAIN, issue_id(config_entry.entry_id))
    assert sensor in issue.translation_placeholders["entities"]


async def test_nobody_writing_is_not_orphaned(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
    mock_metrics: AsyncMock,
    metrics_doc: dict[str, Any],
    config_entry,
) -> None:
    """A holiday: no pace for weeks. Its sensor pauses, nobody is asked to delete its history."""
    config_entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(config_entry.entry_id)
    await hass.async_block_till_done()
    pace = er.async_get(hass).async_get_entity_id(
        "sensor", DOMAIN, f"{INSTANCE}_sw_user_chars_per_hour|user={ANNA}"
    )
    doc = copy.deepcopy(metrics_doc)
    for metric in doc["metrics"]:
        if metric["name"] in ("sw_writing_seconds_today", "sw_user_writing_seconds_today"):
            for sample in metric["samples"]:
                sample["value"] = 0
    mock_metrics.return_value = doc
    await _poll(hass, config_entry)
    freezer.tick(timedelta(days=8))
    await _poll(hass, config_entry)
    assert hass.states.get(pace).state == "unavailable"
    assert ir.async_get(hass).async_get_issue(DOMAIN, issue_id(config_entry.entry_id)) is None

    # The person gone altogether is another matter.
    mock_metrics.return_value = _without(metrics_doc, ANNA)
    await _poll(hass, config_entry)
    freezer.tick(timedelta(days=8))
    await _poll(hass, config_entry)
    issue = ir.async_get(hass).async_get_issue(DOMAIN, issue_id(config_entry.entry_id))
    assert pace in issue.translation_placeholders["entities"]

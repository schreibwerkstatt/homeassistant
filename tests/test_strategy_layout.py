"""Layout of the generated dashboard: no gaps, no value twice, the parts that depend on usage."""

from __future__ import annotations

import json
import subprocess
from typing import Any
from unittest.mock import AsyncMock

import pytest

from custom_components.schreibwerkstatt.frontend import STRATEGY_FILE, async_dashboard_entities
from homeassistant.core import HomeAssistant

from .test_strategy import HARNESS, NODE, _entity_ids, _generate, entries  # noqa: F401

pytestmark = pytest.mark.skipif(NODE is None, reason="needs Node.js")


def _id(entry: dict[str, Any], metric: str, user: str | None = None) -> str:
    return next(e["entity_id"] for e in entry["entities"] if e["metric"] == metric and e["user"] == user)


def _views(dashboard: dict[str, Any]) -> dict[str, dict[str, Any]]:
    return {v["path"]: v for v in dashboard["views"]}


def _cards(view: dict[str, Any]) -> list[dict[str, Any]]:
    return [c for s in view["sections"] for c in s["cards"]]


async def test_history_rows_are_filled(hass: HomeAssistant, entries) -> None:  # noqa: F811
    for section in _views(_generate(hass, entries))["verlauf"]["sections"]:
        assert section["column_span"] == 2
        # 24 columns wide; a chart takes 12 unless told otherwise.
        widths = [c.get("grid_options", {}).get("columns", 12) for c in section["cards"][1:]]
        assert sum(24 if w == "full" else w for w in widths) % 24 == 0, section["cards"][0]["heading"]


async def test_no_tile_twice_on_overview_and_operations(hass: HomeAssistant, entries) -> None:  # noqa: F811
    views = _views(_generate(hass, entries))
    tiles = [{c["entity"] for c in _cards(views[p]) if c["type"] == "tile"} for p in ("heute", "betrieb")]
    assert not tiles[0] & tiles[1]


async def test_week_and_month_only_with_daily_totals(hass: HomeAssistant, entries) -> None:  # noqa: F811
    def totals() -> list[tuple[str, int]]:
        cards = _cards(_views(_generate(hass, entries))["heute"])
        periods = [c["period"]["calendar"] for c in cards if c["type"] == "statistic"]
        return [(p["period"], p["offset"]) for p in periods]

    assert totals() == [("week", 0), ("week", -1), ("month", 0), ("month", -1)]
    # Servers before 4.21: a measurement has no sum.
    hass.states.async_set(_id(entries[0], "sw_chars_today"), "5", {"state_class": "measurement"})
    assert totals() == []


async def test_daily_goal_as_bar(hass: HomeAssistant, entries) -> None:  # noqa: F811
    anna = next(u["user"] for u in entries[0]["users"] if u["name"] == "Anna")
    entries[0]["dashboard_users"] = [anna]
    goal = _id(entries[0], "sw_user_daily_goal_percent", anna)
    # The bar only draws percentages.
    assert hass.states.get(goal).attributes["unit_of_measurement"] == "%"
    views = _views(_generate(hass, entries))
    for path in ("heute", "personen"):
        (card,) = [c for c in _cards(views[path]) if c.get("entity") == goal]
        assert card["features"] == [{"type": "bar-gauge"}]


async def test_idle_model_is_one_row(hass: HomeAssistant, entries) -> None:  # noqa: F811
    tokens, cost = _id(entries[0], "sw_tokens_in_total"), _id(entries[0], "sw_cost_usd_total")

    def generate(change: int) -> dict[str, dict[str, Any]]:
        states = {s.entity_id: {"state": s.state, "attributes": {}} for s in hass.states.async_all()}
        data = {"entries": entries, "states": states, "usage": {tokens: change}}
        out = subprocess.run(
            [NODE, HARNESS, STRATEGY_FILE],
            input=json.dumps(data),
            capture_output=True,
            text=True,
            timeout=30,
            check=True,
        )
        return _views(json.loads(out.stdout))

    used, idle = generate(5), generate(0)
    assert {tokens, cost} <= _entity_ids(used["betrieb"]) & _entity_ids(used["verlauf"])
    (card,) = [c for c in _cards(idle["betrieb"]) if c["type"] == "entities"]
    assert card["entities"] == [{"entity": cost, "name": "Sonnet 4.6"}]
    assert not {tokens, cost} & _entity_ids(idle["verlauf"])
    # Its other values must not turn up under "More values" either.
    assert tokens not in _entity_ids(idle["diagnose"])


async def test_pace_stays_before_anyone_wrote_today(
    hass: HomeAssistant, mock_metrics: AsyncMock, metrics_doc: dict[str, Any], config_entry
) -> None:
    def write(seconds: int) -> None:
        for metric in metrics_doc["metrics"]:
            if metric["name"] in ("sw_writing_seconds_today", "sw_user_writing_seconds_today"):
                for sample in metric["samples"]:
                    sample["value"] = seconds

    write(3600)
    config_entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(config_entry.entry_id)
    await hass.async_block_till_done()

    def pace() -> set[str]:
        (entry,) = async_dashboard_entities(hass)
        return {e["entity_id"] for e in entry["entities"] if e["metric"].endswith("chars_per_hour")}

    before = pace()
    assert len(before) == 3  # everyone together, Anna, Ben

    # The next morning, also after a restart.
    write(0)
    await config_entry.runtime_data.async_refresh()
    assert pace() == before
    assert await hass.config_entries.async_reload(config_entry.entry_id)
    await hass.async_block_till_done()
    assert pace() == before
    loaded = async_dashboard_entities(hass)
    loaded[0]["dashboard_users"] = [u["user"] for u in loaded[0]["users"]]
    views = _views(_generate(hass, loaded))
    for path in ("heute", "personen", "verlauf"):
        assert before & _entity_ids(views[path])
    assert not before & _entity_ids(views["diagnose"])

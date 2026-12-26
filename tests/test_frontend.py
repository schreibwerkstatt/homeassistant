"""Data source of the dashboard strategy."""

from __future__ import annotations

import json
from types import SimpleNamespace
from typing import Any
from unittest.mock import AsyncMock, patch

from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.schreibwerkstatt.const import DOMAIN
from custom_components.schreibwerkstatt.entity import find_device
from homeassistant.core import HomeAssistant
from homeassistant.helpers import device_registry as dr, entity_registry as er

from .conftest import INSTANCE


async def _entities(hass: HomeAssistant, hass_ws_client: Any, config_entry) -> dict[str, Any]:
    config_entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(config_entry.entry_id)
    await hass.async_block_till_done()
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": f"{DOMAIN}/entities"})
    msg = await client.receive_json()
    assert msg["success"], msg
    (entry,) = msg["result"]["entries"]
    return entry


def _find(entry: dict[str, Any], metric: str, name: str | None = None, **labels: str) -> str | None:
    user = next(u["user"] for u in entry["users"] if u["name"] == name) if name else None
    for e in entry["entities"]:
        if e["metric"] == metric and e["user"] == user and e["labels"] == labels:
            return e["entity_id"]
    return None


async def test_entities_by_metric_and_user(
    hass: HomeAssistant, hass_ws_client: Any, mock_metrics: AsyncMock, config_entry
) -> None:
    entry = await _entities(hass, hass_ws_client, config_entry)
    assert entry["includes_users"] is True
    assert [u["name"] for u in entry["users"]] == ["Anna", "Ben"]
    assert entry["dashboard_users"] == []

    # Per-user entities carry a key per person, never the e-mail: every HA user may ask.
    assert "@example.com" not in json.dumps(entry)
    writing = _find(entry, "sw_user_writing_seconds_today", "Anna")
    assert float(hass.states.get(writing).state) == 30
    assert _find(entry, "sw_user_daily_goal_percent", "Anna")
    assert _find(entry, "daily_goal_reached", "Anna").startswith("binary_sensor.")
    assert _find(entry, "sw_user_daily_goal_percent", "Ben") is None

    assert _find(entry, "sw_jobs_ended_24h", status="error")
    assert _find(entry, "sw_tokens_in_total", model="claude-sonnet-4-6", provider="claude")
    # Disabled by default → not offered; device info only → no entity.
    assert _find(entry, "sw_cache_read_tokens_total", model="claude-sonnet-4-6", provider="claude") is None
    assert not any(e["metric"] == "sw_build_info" for e in entry["entities"])


async def test_dashboard_users_from_options(
    hass: HomeAssistant, hass_ws_client: Any, mock_metrics: AsyncMock, config_entry
) -> None:
    config_entry = MockConfigEntry(
        domain=DOMAIN,
        unique_id=INSTANCE,
        data=dict(config_entry.data),
        options={"dashboard_users": ["ben@example.com", "gone@example.com"]},
    )
    entry = await _entities(hass, hass_ws_client, config_entry)
    ben = next(u["user"] for u in entry["users"] if u["name"] == "Ben")
    # Someone chosen who is gone still counts: the choice does not turn into "everyone".
    assert len(entry["dashboard_users"]) == 2
    assert entry["dashboard_users"][0] == ben
    assert "@example.com" not in json.dumps(entry)


async def test_renamed_user_device_and_entity(
    hass: HomeAssistant, hass_ws_client: Any, mock_metrics: AsyncMock, config_entry
) -> None:
    config_entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(config_entry.entry_id)
    await hass.async_block_till_done()
    devices = dr.async_get(hass)
    anna = find_device(devices, config_entry.runtime_data, (DOMAIN, f"{INSTANCE}_user_anna@example.com"))
    devices.async_update_device(anna.id, name_by_user="Zora")
    registry = er.async_get(hass)
    old = registry.async_get_entity_id(
        "sensor", DOMAIN, f"{INSTANCE}_sw_user_writing_seconds_today|user=anna@example.com"
    )
    registry.async_update_entity(old, new_entity_id="sensor.zora_minutes")

    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": f"{DOMAIN}/entities"})
    (entry,) = (await client.receive_json())["result"]["entries"]
    assert [u["name"] for u in entry["users"]] == ["Ben", "Zora"]
    assert _find(entry, "sw_user_writing_seconds_today", "Zora") == "sensor.zora_minutes"


class _Resources:
    """Stand-in for ResourceStorageCollection: empty until loaded."""

    loaded = False

    def __init__(self, stored: list[dict[str, Any]]) -> None:
        self._stored = stored
        self.items: list[dict[str, Any]] = []

    async def async_load(self) -> None:
        self.items = list(self._stored)

    def async_items(self) -> list[dict[str, Any]]:
        return self.items

    async def async_create_item(self, data: dict[str, Any]) -> None:
        self.items.append({"id": f"new{len(self.items)}", "url": data["url"], "type": data["res_type"]})

    async def async_update_item(self, item_id: str, data: dict[str, Any]) -> None:
        next(i for i in self.items if i["id"] == item_id).update(data)

    async def async_delete_item(self, item_id: str) -> None:
        self.items = [i for i in self.items if i["id"] != item_id]


async def test_resource_not_duplicated_and_deduped(hass: HomeAssistant) -> None:
    from custom_components.schreibwerkstatt.frontend import STRATEGY_URL, _async_ensure_resource

    url = f"{STRATEGY_URL}?v=9"
    other = {"id": "x", "url": "/local/card.js", "type": "module"}
    resources = _Resources(
        [other, {"id": "a", "url": f"{STRATEGY_URL}?v=1"}, {"id": "b", "url": f"{STRATEGY_URL}?v=2"}]
    )
    hass.data["lovelace"] = SimpleNamespace(resources=resources)

    assert await _async_ensure_resource(hass, url)
    assert resources.items == [other, {"id": "a", "url": url}]

    # A fresh, unloaded collection on the next start must not get a second copy.
    resources = _Resources([other, {"id": "a", "url": url}])
    hass.data["lovelace"] = SimpleNamespace(resources=resources)
    assert await _async_ensure_resource(hass, url)
    assert resources.items == [other, {"id": "a", "url": url}]


async def test_resource_created_when_missing(hass: HomeAssistant) -> None:
    from custom_components.schreibwerkstatt.frontend import STRATEGY_URL, _async_ensure_resource

    url = f"{STRATEGY_URL}?v=9"
    other = {"id": "x", "url": "/local/card.js", "type": "module"}
    resources = _Resources([other])
    hass.data["lovelace"] = SimpleNamespace(resources=resources)

    assert await _async_ensure_resource(hass, url)
    assert resources.loaded
    assert resources.items == [other, {"id": "new1", "url": url, "type": "module"}]


async def test_resource_yaml_mode(hass: HomeAssistant) -> None:
    from custom_components.schreibwerkstatt.frontend import STRATEGY_URL, _async_ensure_resource

    url = f"{STRATEGY_URL}?v=9"
    # ResourceYAMLCollection: read-only, no async_create_item.
    yaml_resources = SimpleNamespace(loaded=True, async_items=list)
    hass.data["lovelace"] = SimpleNamespace(resources=yaml_resources)

    with patch("homeassistant.components.frontend.add_extra_js_url") as add_js:
        assert await _async_ensure_resource(hass, url)
    add_js.assert_called_once_with(hass, url)


async def test_resource_lovelace_not_ready(hass: HomeAssistant) -> None:
    from custom_components.schreibwerkstatt.frontend import STRATEGY_URL, _async_ensure_resource

    hass.data.pop("lovelace", None)
    assert not await _async_ensure_resource(hass, f"{STRATEGY_URL}?v=9")

"""The dashboard strategy, run in Node against the entities the integration reports."""

from __future__ import annotations

import json
from pathlib import Path
import shutil
import subprocess
from typing import Any
from unittest.mock import AsyncMock

import pytest

from custom_components.schreibwerkstatt.frontend import STRATEGY_FILE, async_dashboard_entities
from homeassistant.core import HomeAssistant

HARNESS = Path(__file__).parent / "strategy_harness.mjs"
NODE = shutil.which("node")

pytestmark = pytest.mark.skipif(NODE is None, reason="needs Node.js")


def _generate(hass: HomeAssistant, entries: list[dict[str, Any]]) -> dict[str, Any]:
    states = {
        s.entity_id: {"state": s.state, "attributes": {"state_class": s.attributes.get("state_class")}}
        for s in hass.states.async_all()
    }
    result = subprocess.run(
        [NODE, HARNESS, STRATEGY_FILE],
        input=json.dumps({"entries": entries, "states": states}),
        capture_output=True,
        text=True,
        timeout=30,
        check=False,
    )
    assert result.returncode == 0, result.stderr
    return json.loads(result.stdout)


def _entity_ids(node: Any) -> set[str]:
    """Every entity a part of the dashboard refers to."""
    if isinstance(node, list):
        return {e for item in node for e in _entity_ids(item)}
    if not isinstance(node, dict):
        return set()
    own = {node["entity"]} if isinstance(node.get("entity"), str) else set()
    listed = {e for e in node.get("entities", []) if isinstance(e, str)}
    return own | listed | {e for value in node.values() for e in _entity_ids(value)}


@pytest.fixture
async def entries(hass: HomeAssistant, mock_metrics: AsyncMock, config_entry) -> list[dict[str, Any]]:
    config_entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(config_entry.entry_id)
    await hass.async_block_till_done()
    return async_dashboard_entities(hass)


async def test_every_entity_is_on_the_dashboard(hass: HomeAssistant, entries: list[dict[str, Any]]) -> None:
    entries[0]["dashboard_users"] = [u["user"] for u in entries[0]["users"]]
    dashboard = _generate(hass, entries)
    assert [v["path"] for v in dashboard["views"]] == ["heute", "personen", "verlauf", "betrieb", "diagnose"]
    known = {e["entity_id"] for e in entries[0]["entities"]}
    shown = _entity_ids(dashboard)
    assert shown <= known
    # Left out on purpose: a person's words today (characters stand in for them) and the
    # AI cost of Ben, who never used AI.
    left_out = {e["metric"] for e in entries[0]["entities"] if e["entity_id"] not in shown}
    assert left_out == {
        "sw_user_words_today",
        "sw_user_cost_usd_today",
        "sw_user_cost_usd_month",
        "sw_user_cost_usd_total",
    }


async def test_person_without_last_seen_is_still_listed(
    hass: HomeAssistant, entries: list[dict[str, Any]]
) -> None:
    entry = entries[0]
    keys = {u["name"]: u["user"] for u in entry["users"]}
    entry["dashboard_users"] = [keys["Anna"]]
    entry["entities"] = [
        e
        for e in entry["entities"]
        if not (e["user"] == keys["Ben"] and e["metric"] == "sw_user_last_seen_timestamp_seconds")
    ]
    people = _generate(hass, entries)["views"][1]
    rows = [c for s in people["sections"] for c in s["cards"] if c["type"] == "entities"]
    assert [r["name"] for card in rows for r in card["entities"]] == ["Ben"]


@pytest.mark.parametrize(
    ("provider", "model", "cloud", "title"),
    [
        ("openai-compat", "kimi", True, "kimi"),
        ("openai-compat", "qwen", False, "Local · qwen"),
        ("openai-compat", "qwen", None, "Local · qwen"),  # server before the field
        ("claude", "claude-opus-5-5", True, "Opus 5.5"),
    ],
)
async def test_models_marked_as_the_server_says(
    hass: HomeAssistant,
    mock_metrics: AsyncMock,
    metrics_doc: dict[str, Any],
    config_entry,
    provider: str,
    model: str,
    cloud: bool | None,
    title: str,
) -> None:
    for metric in metrics_doc["metrics"]:
        if metric["name"] in ("sw_tokens_in_total", "sw_cost_usd_total"):
            sample = {"labels": {"provider": provider, "model": model}, "value": 5}
            metric["samples"] = [sample if cloud is None else {**sample, "cloud": cloud}]
        elif metric["name"] == "sw_tokens_out_total":
            metric["samples"] = []
    config_entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(config_entry.entry_id)
    await hass.async_block_till_done()
    ops = _generate(hass, async_dashboard_entities(hass))["views"][3]
    (card,) = [c for s in ops["sections"] for c in s["cards"] if c["type"] == "entities"]
    assert card["title"] == title
    # A cost only where the server knows a price.
    assert [r["name"] for r in card["entities"]] == (
        ["AI total", "Input tokens"] if provider == "claude" else ["Input tokens"]
    )

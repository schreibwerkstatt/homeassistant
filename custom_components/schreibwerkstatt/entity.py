"""Base entity and device mapping."""

from __future__ import annotations

from collections.abc import Callable
from functools import partial

from homeassistant.core import callback
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.device_registry import DeviceEntry, DeviceEntryType, DeviceInfo, DeviceRegistry
from homeassistant.helpers.entity_platform import AddEntitiesCallback
from homeassistant.helpers.update_coordinator import CoordinatorEntity

from .const import DOMAIN, GOAL_METRIC, GROUP_NAMES, USER_MODEL
from .coordinator import SchreibwerkstattConfigEntry, SchreibwerkstattCoordinator
from .models import Sample


def ui_lang(coordinator: SchreibwerkstattCoordinator) -> str:
    """Language for server-provided names: de for German setups, else en."""
    return "de" if (coordinator.hass.config.language or "").startswith("de") else "en"


def instance_key(coordinator: SchreibwerkstattCoordinator) -> str:
    """Stable prefix for identifiers (server instance_id, else the entry id)."""
    return coordinator.config_entry.unique_id or coordinator.config_entry.entry_id


def sensor_unique_id(coordinator: SchreibwerkstattCoordinator, key: str) -> str:
    """Unique ID of the sensor showing the sample `key`."""
    return f"{instance_key(coordinator)}_{key}"


def goal_unique_id(coordinator: SchreibwerkstattCoordinator, user: str) -> str:
    """Unique ID of a user's "daily goal reached" binary sensor."""
    return f"{instance_key(coordinator)}_daily_goal_reached_{user}"


def is_goal(sample: Sample) -> bool:
    """A user's daily goal sample, which also feeds a "goal reached" binary sensor."""
    return sample.metric.name == GOAL_METRIC and sample.user is not None


def main_device_info(coordinator: SchreibwerkstattCoordinator) -> DeviceInfo:
    """The Schreibwerkstatt instance itself."""
    data = coordinator.data
    return DeviceInfo(
        identifiers={(DOMAIN, instance_key(coordinator))},
        name="Schreibwerkstatt",
        manufacturer="Schreibwerkstatt",
        model="Server",
        sw_version=data.label_value("sw_build_info", "version") or data.version,
        configuration_url=coordinator.client.url,
        entry_type=DeviceEntryType.SERVICE,
    )


def user_identifier(coordinator: SchreibwerkstattCoordinator, email: str) -> tuple[str, str]:
    """Device identifier of one user."""
    return (DOMAIN, f"{instance_key(coordinator)}_user_{email}")


def device_info_for(coordinator: SchreibwerkstattCoordinator, sample: Sample) -> DeviceInfo:
    """Device a sample belongs to: main, group or user device."""
    group = sample.metric.group
    if group == "server":
        return main_device_info(coordinator)
    lang = ui_lang(coordinator)
    root = instance_key(coordinator)
    # Plain kwargs, not `DeviceInfo | DeviceInfo`: since HA 2026.11 DeviceInfo is a
    # dataclass, no longer a TypedDict, and merging with `|` raises TypeError.
    sub = {
        "manufacturer": "Schreibwerkstatt",
        "via_device": (DOMAIN, root),
        "entry_type": DeviceEntryType.SERVICE,
    }
    if group == "user" and sample.user:
        return DeviceInfo(
            **sub,
            identifiers={user_identifier(coordinator, sample.user)},
            name=sample.labels.get("user_name") or sample.user,
            model=USER_MODEL[lang],
        )
    title = GROUP_NAMES[lang].get(group, group)
    return DeviceInfo(
        **sub, identifiers={(DOMAIN, f"{root}_{group}")}, name=f"Schreibwerkstatt {title}", model=title
    )


def find_device(
    registry: DeviceRegistry, coordinator: SchreibwerkstattCoordinator, identifier: tuple[str, str]
) -> DeviceEntry | None:
    """This entry's device with `identifier`.

    HA 2026.8+ deprecates async_get_device (identifiers are only unique per config
    entry); the replacement does not exist in older versions we still support.
    """
    if by_identifier := getattr(registry, "async_get_device_by_identifier", None):
        return by_identifier(identifier, coordinator.config_entry.entry_id)
    return registry.async_get_device(identifiers={identifier})


def _with_dormant(coordinator: SchreibwerkstattCoordinator) -> dict[str, Sample]:
    """Current samples, plus derived ones without a value right now whose sensor exists.

    HA lists a registered entity nobody adds as no longer provided. After a restart
    before anyone wrote today that would be the pace. One never seen stays away.
    """
    out = dict(coordinator.data.samples)
    registry = er.async_get(coordinator.hass)
    for key, (metric, labels) in coordinator.data.dormant.items():
        if registry.async_get_entity_id("sensor", DOMAIN, sensor_unique_id(coordinator, key)):
            # The value is never shown: entities read theirs from coordinator.data.samples.
            out[key] = Sample(key, metric, labels, 0.0)
    return out


@callback
def async_add_for_samples(
    entry: SchreibwerkstattConfigEntry,
    async_add_entities: AddEntitiesCallback,
    wanted: Callable[[Sample], bool],
    factory: Callable[[SchreibwerkstattCoordinator, Sample], SchreibwerkstattEntity],
) -> None:
    """Create an entity for every wanted sample now and whenever one shows up later.

    A sample counts as handled while its entity exists: one deleted from the registry
    (repair, device removal) is created again once the server reports it again.

    HA drops a disabled entity right after adding it. That one is not tried again on
    every poll, only after its sample was gone for a while; enabling it reloads the entry.
    """
    coordinator = entry.runtime_data
    known: set[str] = set()
    disabled: set[str] = set()

    @callback
    def _on_remove(key: str, entity: SchreibwerkstattEntity) -> None:
        if entity.registry_entry is not None and entity.registry_entry.disabled:
            disabled.add(key)
        else:
            known.discard(key)

    @callback
    def _add_new() -> None:
        samples = _with_dormant(coordinator)
        gone = disabled - samples.keys()
        disabled.difference_update(gone)
        known.difference_update(gone)
        new = []
        for key, sample in samples.items():
            if key in known or not wanted(sample):
                continue
            known.add(key)
            entity = factory(coordinator, sample)
            entity.async_on_remove(partial(_on_remove, key, entity))
            new.append(entity)
        if new:
            async_add_entities(new)

    _add_new()
    entry.async_on_unload(coordinator.async_add_listener(_add_new))


class SchreibwerkstattEntity(CoordinatorEntity[SchreibwerkstattCoordinator]):
    """Entity bound to one sample key of the metrics document."""

    _attr_has_entity_name = True

    def __init__(self, coordinator: SchreibwerkstattCoordinator, sample: Sample) -> None:
        super().__init__(coordinator)
        self._key = sample.key
        self._attr_device_info = device_info_for(coordinator, sample)

    @property
    def sample(self) -> Sample | None:
        """Current sample, None if the server no longer reports it."""
        return self.coordinator.data.samples.get(self._key)

    @property
    def available(self) -> bool:
        return super().available and self.sample is not None

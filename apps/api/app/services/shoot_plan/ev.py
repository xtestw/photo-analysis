from __future__ import annotations

import math
from pathlib import Path

import yaml

_RULES_PATH = Path(__file__).resolve().parents[5] / "config" / "rules" / "ev_compensation.yaml"


def estimate_ev(aperture: float, shutter_s: float, iso: float) -> float:
    if aperture <= 0 or shutter_s <= 0 or iso <= 0:
        return 12.0
    return math.log2((aperture**2) / shutter_s) - math.log2(iso / 100.0)


def _load_rules() -> dict:
    if _RULES_PATH.is_file():
        with _RULES_PATH.open(encoding="utf-8") as f:
            return yaml.safe_load(f) or {}
    return {}


def context_ev_delta(shooting_context) -> float:
    rules = _load_rules()
    delta = shooting_context.ev_delta_vs_clear

    tod_map = rules.get("time_of_day", {})
    delta += float(tod_map.get(shooting_context.time_of_day, 0.0))

    override_map = rules.get("lighting_override", {})
    for tag in shooting_context.lighting_override:
        delta += float(override_map.get(tag, 0.0))

    weather = shooting_context.weather
    if weather and weather.cloud_cover is not None:
        for band in rules.get("cloud_cover_ev", []):
            if weather.cloud_cover <= band.get("max", 1.0):
                delta += float(band.get("delta", 0.0))
                break

    return delta


def min_shutter_for_scene(scene: str) -> float:
    rules = _load_rules()
    return float(rules.get("scene_min_shutter", {}).get(scene, 0.008))

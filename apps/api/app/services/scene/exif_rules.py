from pathlib import Path

import yaml

from app.config import settings

_RULES_PATH = Path(__file__).resolve().parents[5] / "config" / "rules" / "scene_exif_rules.yaml"


def _load_rules() -> dict:
    path = _RULES_PATH
    if not path.exists():
        alt = Path(settings.rules_dir) / "scene_exif_rules.yaml"
        path = alt if alt.exists() else _RULES_PATH
    with open(path, encoding="utf-8") as f:
        return yaml.safe_load(f)


def _match_when(when: dict, hints: dict) -> bool:
    if "scene_capture_type_contains" in when:
        val = hints.get("scene_capture_type", "")
        if when["scene_capture_type_contains"].lower() not in str(val).lower():
            return False
    if "flash_fired" in when and hints.get("flash_fired") != when["flash_fired"]:
        return False
    if "iso_gte" in when:
        iso = hints.get("iso")
        if iso is None or iso < when["iso_gte"]:
            return False
    if "shutter_speed_lte" in when:
        ss = hints.get("shutter_speed")
        if ss is None or ss > when["shutter_speed_lte"]:
            return False
    return True


def detect_scene_from_exif(hints: dict) -> tuple[str | None, float]:
    data = _load_rules()
    for rule in data.get("rules", []):
        if _match_when(rule.get("when", {}), hints):
            return rule["scene"], float(rule["confidence"])
    return None, 0.0

from pathlib import Path

import yaml

from app.schemas.analysis import SuggestionBlock
from app.schemas.param import AnalysisParams, ParamField, ParamSource

_RULES_PATH = Path(__file__).resolve().parents[5] / "config" / "rules" / "suggestion_rules.yaml"
DEVICE_ORDER = ["phone", "m43", "aps_c", "full_frame", "medium_format"]


def _load_rules() -> dict:
    with open(_RULES_PATH, encoding="utf-8") as f:
        return yaml.safe_load(f)


def _compare_tip(param_name: str, actual: ParamField | None, lo: float, hi: float) -> str | None:
    if actual is None or not isinstance(actual.value, (int, float)):
        return None
    v = float(actual.value)
    if v < lo:
        return f"你的{param_name}偏低，本场景建议不低于 {lo}"
    if v > hi:
        return f"你的{param_name}偏高，本场景建议不高于 {hi}"
    return None


def build_suggestions(scene: str, params: AnalysisParams) -> list[SuggestionBlock]:
    data = _load_rules()
    scene_rules = data["scenes"].get(scene) or data["scenes"]["general"]
    labels = {t["id"]: t["label"] for t in data["device_tiers"]}
    blocks: list[SuggestionBlock] = []

    for tier in DEVICE_ORDER:
        tier_data = scene_rules.get(tier, scene_rules.get("full_frame", {}))
        ranges = {
            "aperture": tier_data.get("aperture", {}),
            "shutter_speed": tier_data.get("shutter_speed", {}),
            "iso": tier_data.get("iso", {}),
        }
        tips = list(tier_data.get("tips", []))
        if params.iso and "iso" in ranges and "min" in ranges["iso"]:
            extra = _compare_tip("ISO", params.iso, ranges["iso"]["min"], ranges["iso"]["max"])
            if extra:
                tips.append(extra)
        if params.aperture and "aperture" in ranges and "min" in ranges["aperture"]:
            extra = _compare_tip("光圈", params.aperture, ranges["aperture"]["min"], ranges["aperture"]["max"])
            if extra:
                tips.append(extra)

        blocks.append(
            SuggestionBlock(
                device_tier=tier,
                label=labels.get(tier, tier),
                ranges=ranges,
                tips=tips,
            )
        )
    return blocks

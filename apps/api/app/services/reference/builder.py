from __future__ import annotations

from pathlib import Path

import yaml

from app.schemas.param import AnalysisParams
from app.schemas.reference import LightingProfile, ReferenceProfile

_RULES_PATH = (
    Path(__file__).resolve().parents[5] / "config" / "rules" / "lighting_inference.yaml"
)

_SCENE_LABELS = {
    "portrait": "人像",
    "landscape": "风光",
    "night": "夜景",
    "street": "街拍",
    "macro": "微距",
    "sports": "运动",
    "food": "美食",
    "general": "通用",
}


def _param_float(params: dict, key: str) -> float | None:
    field = params.get(key)
    if not field or field.get("value") is None:
        return None
    try:
        return float(field["value"])
    except (TypeError, ValueError):
        return None


def _infer_lighting(params: dict, scene: str) -> LightingProfile:
    aperture = _param_float(params, "aperture")
    shutter = _param_float(params, "shutter_speed")
    iso = _param_float(params, "iso")
    ev_bias = _param_float(params, "exposure_bias")

    lighting_type = "unknown"
    if scene == "night" or (iso and iso >= 1600) or (shutter and shutter >= 0.5):
        lighting_type = "night"
    elif aperture and aperture <= 2.8 and scene in ("portrait", "macro"):
        lighting_type = "side"
    elif scene == "landscape":
        lighting_type = "diffused"
    elif scene in ("portrait", "street"):
        lighting_type = "front"

    brightness = "normal"
    if ev_bias is not None:
        if ev_bias < -0.3:
            brightness = "under"
        elif ev_bias > 0.3:
            brightness = "over"
    elif iso and iso >= 3200:
        brightness = "under"

    contrast = "normal"
    if scene in ("portrait", "street", "night") and aperture and aperture <= 2.8:
        contrast = "high"
    elif scene == "landscape" and aperture and aperture >= 8:
        contrast = "low"

    color_temp = "neutral"
    if scene == "night":
        color_temp = "cool"
    elif scene in ("portrait", "food"):
        color_temp = "warm"

    return LightingProfile(
        type=lighting_type,
        brightness=brightness,
        contrast=contrast,
        color_temp=color_temp,
    )


def _aperture_desc(aperture: float | None) -> str:
    if aperture is None:
        return "光圈信息缺失"
    if aperture <= 2:
        return f"大光圈 f/{aperture:g}，景深较浅"
    if aperture <= 4:
        return f"光圈 f/{aperture:g}，景深适中"
    return f"小光圈 f/{aperture:g}，景深较大"


def _build_summary(scene: str, params: dict, lighting: LightingProfile) -> str:
    labels = _load_labels()
    scene_label = labels.get("scene_labels", {}).get(scene, _SCENE_LABELS.get(scene, scene))
    bright = labels.get("brightness_labels", {}).get(lighting.brightness, lighting.brightness)
    contrast = labels.get("contrast_labels", {}).get(lighting.contrast, lighting.contrast)
    temp = labels.get("color_temp_labels", {}).get(lighting.color_temp, lighting.color_temp)
    aperture = _param_float(params, "aperture")
    parts = [scene_label, _aperture_desc(aperture), bright, contrast, temp]
    return "，".join(p for p in parts if p)


def _load_labels() -> dict:
    if _RULES_PATH.is_file():
        with _RULES_PATH.open(encoding="utf-8") as f:
            return yaml.safe_load(f) or {}
    return {}


def build_reference_profile(
    *,
    params: dict,
    scene: str,
    scene_source: str,
    scene_confidence: float,
    interpretation: str,
) -> ReferenceProfile:
    lighting = _infer_lighting(params, scene)
    summary = _build_summary(scene, params, lighting)
    return ReferenceProfile(
        params=AnalysisParams.model_validate(params),
        scene=scene,
        scene_source=scene_source,
        scene_confidence=scene_confidence,
        lighting=lighting,
        target_look_summary=summary,
        interpretation=interpretation,
    )

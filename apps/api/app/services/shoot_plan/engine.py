from __future__ import annotations

from pathlib import Path

import yaml

from app.schemas.reference import ReferenceProfile
from app.schemas.shoot_context import GearProfile, ShootingContext, StyleIntent
from app.schemas.shoot_plan import ShootPlan
from app.services.shoot_plan.ev import context_ev_delta, estimate_ev, min_shutter_for_scene
from app.services.shoot_plan.gear_mapper import solve_exposure
from app.services.shoot_plan.post_templates import build_post_edit

_SCENES_PATH = Path(__file__).resolve().parents[5] / "config" / "rules" / "shoot_plan_scenes.yaml"


def _param_float(params: dict, key: str) -> float | None:
    field = params.get(key)
    if not field:
        return None
    val = field.get("value") if isinstance(field, dict) else getattr(field, "value", None)
    if val is None:
        return None
    try:
        return float(val)
    except (TypeError, ValueError):
        return None


def _target_ev_from_style(style: StyleIntent) -> float:
    rules = {}
    if _SCENES_PATH.is_file():
        with _SCENES_PATH.open(encoding="utf-8") as f:
            rules = yaml.safe_load(f) or {}
    scene_cfg = rules.get("scenes", {}).get(style.scene, {"base_ev": 12.0, "style_delta": {}})
    ev = float(scene_cfg.get("base_ev", 12.0))
    deltas = scene_cfg.get("style_delta", {})
    for tag in style.style_tags:
        ev += float(deltas.get(tag, 0.0))
    return ev


def build_shoot_plan(
    *,
    reference_profile: ReferenceProfile | None,
    style_intent: StyleIntent | None,
    shooting_context: ShootingContext,
    gear: GearProfile,
) -> ShootPlan:
    scene = reference_profile.scene if reference_profile else style_intent.scene  # type: ignore[union-attr]

    if reference_profile:
        params = reference_profile.params.model_dump(mode="json")
        ref_ap = _param_float(params, "aperture")
        ref_sh = _param_float(params, "shutter_speed")
        ref_iso = _param_float(params, "iso")
        base_ev = estimate_ev(
            ref_ap or 2.8,
            ref_sh or 0.008,
            ref_iso or 400,
        )
    else:
        ref_ap = ref_sh = ref_iso = None
        base_ev = _target_ev_from_style(style_intent)  # type: ignore[arg-type]

    env_delta = context_ev_delta(shooting_context)
    target_ev = base_ev + env_delta

    settings, warnings = solve_exposure(
        target_ev,
        gear,
        min_shutter_for_scene(scene),
        ref_ap,
        ref_sh,
        ref_iso,
    )

    for s in settings:
        if s.key == "aperture":
            s.reason = f"{s.reason}；今日环境补偿约 {env_delta:+.1f} EV"
            break

    post = build_post_edit(reference_profile=reference_profile, style_intent=style_intent)

    return ShootPlan(camera_settings=settings, warnings=warnings, post_edit=post)

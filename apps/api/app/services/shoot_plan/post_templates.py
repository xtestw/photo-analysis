from __future__ import annotations

from pathlib import Path

import yaml

from app.schemas.reference import ReferenceProfile
from app.schemas.shoot_context import StyleIntent
from app.schemas.shoot_plan import LrMobileItem, PostEdit, PostPreset

_RULES_PATH = Path(__file__).resolve().parents[5] / "config" / "rules" / "post_edit_templates.yaml"


def _load_templates() -> list[dict]:
    if not _RULES_PATH.is_file():
        return []
    with _RULES_PATH.open(encoding="utf-8") as f:
        data = yaml.safe_load(f) or {}
    raw = data.get("templates", [])
    if isinstance(raw, dict):
        items: list[dict] = []
        for key, tpl in raw.items():
            if isinstance(tpl, dict):
                entry = dict(tpl)
                entry.setdefault("id", key)
                items.append(entry)
        return items
    return list(raw)


def _template_score(
    tpl: dict, scene: str, color_temp: str, style_tags: list[str]
) -> int:
    if tpl.get("id") == "default":
        return 0
    match = tpl.get("match", {})
    scenes = match.get("scenes", [])
    if scenes and scene not in scenes:
        return -1
    temps = match.get("color_temp", [])
    if temps and color_temp not in temps:
        return -1
    score = 1
    if scenes:
        score += 2
    if temps:
        score += 1
    tag_ids = match.get("style_tags", [])
    if tag_ids:
        if not style_tags or not any(t in style_tags for t in tag_ids):
            return -1
        score += 5
    return score


def build_post_edit(
    *,
    reference_profile: ReferenceProfile | None,
    style_intent: StyleIntent | None,
) -> PostEdit:
    scene = reference_profile.scene if reference_profile else (style_intent.scene if style_intent else "general")
    color_temp = (
        reference_profile.lighting.color_temp
        if reference_profile
        else "neutral"
    )

    style_tags = list(style_intent.style_tags) if style_intent else []
    best_score = -1
    chosen = None
    fallback = None
    for tpl in _load_templates():
        if tpl.get("id") == "default":
            fallback = tpl
            continue
        score = _template_score(tpl, scene, color_temp, style_tags)
        if score > best_score:
            best_score = score
            chosen = tpl
    tpl = chosen or fallback or {}

    direction = list(tpl.get("direction", ["以直方图微调曝光即可"]))
    lr = [LrMobileItem.model_validate(x) for x in tpl.get("lightroom_mobile", [])]
    presets = [PostPreset.model_validate(x) for x in tpl.get("presets", [])]

    if style_intent and style_intent.description:
        direction.insert(0, f"风格意图：{style_intent.description[:120]}")

    return PostEdit(direction=direction, lightroom_mobile=lr, presets=presets)

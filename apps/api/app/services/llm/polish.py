from __future__ import annotations

import json
import logging
import re
from pathlib import Path

import yaml

from app.schemas.reference import ReferenceProfile
from app.schemas.shoot_plan import PostEdit, ShootPlan
from app.services.llm.client import chat_completion, llm_polish_available

logger = logging.getLogger(__name__)

_SCENES_PATH = Path(__file__).resolve().parents[5] / "config" / "rules" / "shoot_plan_scenes.yaml"


def _extract_json(text: str) -> dict:
    text = text.strip()
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        match = re.search(r"\{[^{}]*\}", text, re.DOTALL)
        if match:
            return json.loads(match.group())
        raise


def _scene_style_tag_ids(scene: str) -> list[str]:
    if not _SCENES_PATH.is_file():
        return []
    with _SCENES_PATH.open(encoding="utf-8") as f:
        rules = yaml.safe_load(f) or {}
    deltas = rules.get("scenes", {}).get(scene, {}).get("style_delta", {})
    return list(deltas.keys())


async def polish_target_look_summary(
    thumb_bytes: bytes, profile: ReferenceProfile
) -> ReferenceProfile:
    if not llm_polish_available():
        return profile
    prompt = (
        "你是摄影讲师。结合照片与规则草稿，用一句中文（20–45字）描述画面效果："
        "景别、曝光明暗、色调、景深。只输出这一句。\n"
        f"场景：{profile.scene}\n"
        f"规则草稿：{profile.target_look_summary}"
    )
    try:
        text = await chat_completion(prompt=prompt, thumb_bytes=thumb_bytes, max_tokens=120)
        line = text.split("\n")[0].strip().strip("\"'")
        if len(line) < 8:
            return profile
        return profile.model_copy(
            update={"target_look_summary": line, "summary_source": "llm"}
        )
    except Exception as e:
        logger.warning("LLM polish target_look_summary failed: %s", e)
        return profile


async def polish_shoot_plan_post(plan: ShootPlan) -> ShootPlan:
    if not llm_polish_available() or not plan.post_edit.direction:
        return plan
    directions = plan.post_edit.direction
    prompt = (
        "将下列后期调整建议改写为更自然的中文摄影师口吻，含义不变。"
        '只返回 JSON：{"direction": ["...", ...]}\n'
        f"原文：{json.dumps(directions, ensure_ascii=False)}"
    )
    try:
        raw = await chat_completion(prompt=prompt, thumb_bytes=None, max_tokens=500)
        data = _extract_json(raw)
        new_dirs = data.get("direction")
        if not isinstance(new_dirs, list) or not new_dirs:
            return plan
        cleaned = [str(d).strip() for d in new_dirs if str(d).strip()]
        if not cleaned:
            return plan
        post = plan.post_edit.model_copy(update={"direction": cleaned})
        return plan.model_copy(update={"post_edit": post})
    except Exception as e:
        logger.warning("LLM polish post_edit failed: %s", e)
        return plan


async def infer_style_tags_from_description(
    description: str, scene: str
) -> list[str]:
    if not llm_polish_available():
        return []
    text = description.strip()
    if len(text) < 2:
        return []
    allowed = _scene_style_tag_ids(scene)
    if not allowed:
        return []
    prompt = (
        "根据用户对照片风格的文字描述，从下列标签 id 中选 0–3 个最匹配的。"
        f'只返回 JSON：{{"style_tags": ["id", ...]}}\n'
        f"场景：{scene}\n"
        f"可选 id：{', '.join(allowed)}\n"
        f"用户描述：{text}"
    )
    try:
        raw = await chat_completion(prompt=prompt, thumb_bytes=None, max_tokens=120)
        data = _extract_json(raw)
        tags = data.get("style_tags", [])
        if not isinstance(tags, list):
            return []
        return [t for t in tags if isinstance(t, str) and t in allowed][:3]
    except Exception as e:
        logger.warning("LLM infer style tags failed: %s", e)
        return []

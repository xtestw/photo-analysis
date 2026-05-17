from unittest.mock import AsyncMock, patch

import pytest

from app.schemas.reference import LightingProfile, ReferenceProfile
from app.schemas.param import AnalysisParams
from app.schemas.shoot_plan import PostEdit, ShootPlan
from app.services.llm import polish as polish_mod
from app.services.llm.polish import (
    infer_style_tags_from_description,
    polish_shoot_plan_post,
    polish_target_look_summary,
)


def _sample_profile() -> ReferenceProfile:
    return ReferenceProfile(
        params=AnalysisParams(),
        scene="portrait",
        scene_source="exif",
        scene_confidence=0.9,
        lighting=LightingProfile(
            type="side",
            brightness="normal",
            contrast="high",
            color_temp="cool",
        ),
        target_look_summary="人像，大光圈，冷调",
        interpretation="test",
    )


@pytest.mark.asyncio
async def test_polish_target_look_summary_when_disabled():
    profile = _sample_profile()
    with patch.object(polish_mod, "llm_polish_available", return_value=False):
        out = await polish_target_look_summary(b"thumb", profile)
    assert out.summary_source == "rules"


@pytest.mark.asyncio
async def test_polish_target_look_summary_success():
    profile = _sample_profile()
    with (
        patch.object(polish_mod, "llm_polish_available", return_value=True),
        patch.object(
            polish_mod,
            "chat_completion",
            AsyncMock(return_value="浅景深人像，略欠曝，冷色温，反差偏高"),
        ),
    ):
        out = await polish_target_look_summary(b"thumb", profile)
    assert out.summary_source == "llm"
    assert "浅景深" in out.target_look_summary


@pytest.mark.asyncio
async def test_polish_shoot_plan_post_directions():
    plan = ShootPlan(
        camera_settings=[],
        warnings=[],
        post_edit=PostEdit(
            direction=["提阴影"],
            lightroom_mobile=[],
            presets=[],
        ),
    )
    with (
        patch.object(polish_mod, "llm_polish_available", return_value=True),
        patch.object(
            polish_mod,
            "chat_completion",
            AsyncMock(return_value='{"direction": ["轻微提亮阴影，保留层次"]}'),
        ),
    ):
        out = await polish_shoot_plan_post(plan)
    assert "阴影" in out.post_edit.direction[0]


@pytest.mark.asyncio
async def test_infer_style_tags_from_description():
    with (
        patch.object(polish_mod, "llm_polish_available", return_value=True),
        patch.object(
            polish_mod,
            "chat_completion",
            AsyncMock(return_value='{"style_tags": ["creamy"]}'),
        ),
    ):
        tags = await infer_style_tags_from_description("想要奶油肤色", "portrait")
    assert tags == ["creamy"]

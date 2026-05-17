import pytest

from app.schemas.reference import LightingProfile, ReferenceProfile
from app.schemas.param import AnalysisParams, ParamField, ParamSource
from app.schemas.shoot_context import (
    GearBody,
    GearLens,
    GearProfile,
    LocationInput,
    ShootingContext,
)
from app.services.shoot_plan.engine import build_shoot_plan


@pytest.fixture
def reference_portrait_profile():
    params = AnalysisParams(
        aperture=ParamField(value=2.8, unit="f", source=ParamSource.exif, confidence=1.0),
        shutter_speed=ParamField(value=0.005, unit="s", source=ParamSource.exif, confidence=1.0),
        iso=ParamField(value=400, unit="iso", source=ParamSource.exif, confidence=1.0),
    )
    return ReferenceProfile(
        params=params,
        scene="portrait",
        scene_source="exif",
        scene_confidence=0.95,
        lighting=LightingProfile(
            type="side", brightness="normal", contrast="high", color_temp="cool"
        ),
        target_look_summary="人像，大光圈",
        interpretation="test",
    )


@pytest.fixture
def gear_full_frame():
    return GearProfile(
        id="g1",
        body=GearBody(brand="Sony", model="A7", sensor_format="full_frame", iso_performance="good"),
        lens=GearLens(name="50/1.8", focal_length_mm=50, max_aperture=1.8, zoom=False),
    )


@pytest.fixture
def shooting_context_overcast():
    return ShootingContext(
        date="2026-05-16",
        time_of_day="afternoon",
        location=LocationInput(lat=31.2, lon=121.5, label="上海"),
        lighting_override=["overcast"],
        ev_delta_vs_clear=0.0,
    )


def test_shoot_plan_adjusts_for_overcast(
    reference_portrait_profile, gear_full_frame, shooting_context_overcast
):
    plan = build_shoot_plan(
        reference_profile=reference_portrait_profile,
        style_intent=None,
        shooting_context=shooting_context_overcast,
        gear=gear_full_frame,
    )
    keys = {s.key for s in plan.camera_settings}
    assert "aperture" in keys and "iso" in keys
    assert any("EV" in s.reason or "环境" in s.reason for s in plan.camera_settings)
    assert len(plan.post_edit.direction) >= 1

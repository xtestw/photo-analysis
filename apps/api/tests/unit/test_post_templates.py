from app.schemas.reference import LightingProfile, ReferenceProfile
from app.schemas.param import AnalysisParams
from app.schemas.shoot_context import StyleIntent
from app.services.shoot_plan.post_templates import build_post_edit


def _ref(scene: str, color_temp: str = "cool") -> ReferenceProfile:
    return ReferenceProfile(
        params=AnalysisParams(),
        scene=scene,
        scene_source="exif",
        scene_confidence=1.0,
        lighting=LightingProfile(
            type="side",
            brightness="normal",
            contrast="normal",
            color_temp=color_temp,
        ),
        target_look_summary="test",
        interpretation="test",
    )


def test_style_tag_selects_creamy_portrait():
    post = build_post_edit(
        reference_profile=None,
        style_intent=StyleIntent(
            scene="portrait",
            style_tags=["creamy"],
            description="",
        ),
    )
    labels = [p.label for p in post.presets]
    assert "奶油人像" in labels


def test_night_cityscape_template():
    post = build_post_edit(
        reference_profile=None,
        style_intent=StyleIntent(scene="night", style_tags=["cityscape"], description=""),
    )
    assert any("夜景" in p.label for p in post.presets)

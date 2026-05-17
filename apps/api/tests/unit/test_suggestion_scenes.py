from app.schemas.param import AnalysisParams, ParamField, ParamSource
from app.services.suggestions.engine import build_suggestions


def test_landscape_scene_has_distinct_tips():
    params = AnalysisParams(
        iso=ParamField(value=100, unit="iso", source=ParamSource.exif, confidence=1.0),
    )
    blocks = build_suggestions("landscape", params)
    tips = " ".join(blocks[0].tips)
    assert "风光" in tips or "景深" in tips


def test_unknown_scene_falls_back_to_general():
    params = AnalysisParams()
    blocks = build_suggestions("nonexistent_scene", params)
    assert len(blocks) == 5

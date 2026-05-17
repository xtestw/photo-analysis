from app.schemas.param import AnalysisParams, ParamField, ParamSource
from app.services.suggestions.engine import build_suggestions


def test_engine_returns_five_device_tiers():
    params = AnalysisParams(
        aperture=ParamField(value=2.8, unit="f", source=ParamSource.exif, confidence=1.0),
        iso=ParamField(value=400, unit="iso", source=ParamSource.exif, confidence=1.0),
    )
    blocks = build_suggestions(scene="portrait", params=params)
    tiers = {b.device_tier for b in blocks}
    assert tiers == {"phone", "m43", "aps_c", "full_frame", "medium_format"}

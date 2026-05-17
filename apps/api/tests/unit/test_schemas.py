from app.schemas.param import ParamField, ParamSource


def test_param_field_serializes():
    p = ParamField(value=2.8, unit="f", source=ParamSource.exif, confidence=1.0)
    d = p.model_dump()
    assert d["value"] == 2.8
    assert d["source"] == "exif"

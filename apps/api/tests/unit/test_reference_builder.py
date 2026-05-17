from app.services.reference.builder import build_reference_profile


def test_portrait_exif_summary():
    params = {
        "aperture": {"value": 2.8, "unit": "f", "source": "exif", "confidence": 1.0},
        "iso": {"value": 400, "unit": "iso", "source": "exif", "confidence": 1.0},
        "shutter_speed": {"value": 0.005, "unit": "s", "source": "exif", "confidence": 1.0},
        "focal_length_35mm": {"value": 85, "unit": "mm", "source": "exif", "confidence": 1.0},
    }
    profile = build_reference_profile(
        params=params,
        scene="portrait",
        scene_source="exif",
        scene_confidence=0.95,
        interpretation="光圈较大，景深较浅。",
    )
    assert profile.scene == "portrait"
    assert profile.lighting.type in ("side", "front", "unknown")
    assert "人像" in profile.target_look_summary

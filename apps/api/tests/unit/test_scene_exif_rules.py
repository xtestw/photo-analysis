from app.services.scene.exif_rules import detect_scene_from_exif


def test_portrait_scene_from_exif_mode():
    hints = {"scene_capture_type": "Portrait"}
    scene, conf = detect_scene_from_exif(hints)
    assert scene == "portrait"
    assert conf >= 0.9

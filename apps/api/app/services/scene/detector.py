from app.services.scene.exif_rules import detect_scene_from_exif
from app.services.vision.base import VisionAdapter


async def detect_scene(
    hints: dict, thumb_bytes: bytes, vision: VisionAdapter
) -> tuple[str, str, float]:
    scene, conf = detect_scene_from_exif(hints)
    if scene:
        return scene, "exif", conf
    pred = await vision.classify_scene(thumb_bytes)
    if pred.confidence < 0.6:
        return "general", "ai", pred.confidence
    return pred.scene, "ai", pred.confidence

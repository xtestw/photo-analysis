from app.services.vision.base import ParamEstimate, ScenePrediction, VisionAdapter


class MockVisionAdapter(VisionAdapter):
    async def classify_scene(self, thumb_bytes: bytes) -> ScenePrediction:
        return ScenePrediction(scene="general", confidence=0.75)

    async def estimate_params(self, thumb_bytes: bytes, missing: list[str]) -> ParamEstimate:
        return ParamEstimate(
            aperture=2.8 if "aperture" in missing else None,
            shutter_speed=0.008 if "shutter_speed" in missing else None,
            iso=400.0 if "iso" in missing else None,
            confidence=0.7,
        )

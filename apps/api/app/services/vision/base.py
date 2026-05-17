from abc import ABC, abstractmethod
from dataclasses import dataclass


@dataclass
class ScenePrediction:
    scene: str
    confidence: float


@dataclass
class ParamEstimate:
    aperture: float | None = None
    shutter_speed: float | None = None
    iso: float | None = None
    confidence: float = 0.7


class VisionAdapter(ABC):
    @abstractmethod
    async def classify_scene(self, thumb_bytes: bytes) -> ScenePrediction: ...

    @abstractmethod
    async def estimate_params(self, thumb_bytes: bytes, missing: list[str]) -> ParamEstimate: ...

from dataclasses import dataclass

from app.schemas.param import AnalysisParams, ParamField, ParamSource
from app.services.exif.parser import parse_exif
from app.services.pipeline.preprocess import make_thumbnail
from app.services.scene.detector import detect_scene
from app.services.suggestions.engine import build_suggestions
from app.services.suggestions.interpreter import build_interpretation
from app.services.vision.base import VisionAdapter


@dataclass
class PipelineResult:
    scene: str
    scene_source: str
    scene_confidence: float
    params: AnalysisParams
    suggestions: list
    interpretation: str
    partial: bool
    thumb_bytes: bytes
    exif_raw: dict


def _missing_core(params: AnalysisParams) -> list[str]:
    missing = []
    if params.aperture is None:
        missing.append("aperture")
    if params.shutter_speed is None:
        missing.append("shutter_speed")
    if params.iso is None:
        missing.append("iso")
    return missing


def merge_estimates(params: AnalysisParams, est) -> AnalysisParams:
    data = params.model_dump()
    conf = est.confidence
    if est.aperture is not None and data.get("aperture") is None:
        data["aperture"] = ParamField(value=est.aperture, unit="f", source=ParamSource.ai, confidence=conf)
    if est.shutter_speed is not None and data.get("shutter_speed") is None:
        data["shutter_speed"] = ParamField(
            value=est.shutter_speed, unit="s", source=ParamSource.ai, confidence=conf
        )
    if est.iso is not None and data.get("iso") is None:
        data["iso"] = ParamField(value=est.iso, unit="iso", source=ParamSource.ai, confidence=conf)
    return AnalysisParams.model_validate(data)


async def run_analysis(image_bytes: bytes, vision: VisionAdapter) -> PipelineResult:
    thumb = make_thumbnail(image_bytes)
    exif = parse_exif(image_bytes)
    scene, src, conf = await detect_scene(exif.scene_hints, thumb, vision)
    params = exif.params
    missing = _missing_core(params)
    partial = False
    if missing:
        est = await vision.estimate_params(thumb, missing)
        params = merge_estimates(params, est)
        partial = any(
            getattr(params, k) and getattr(params, k).source == ParamSource.ai for k in missing
        )
    suggestions = build_suggestions(scene, params)
    interpretation = build_interpretation(params)
    return PipelineResult(
        scene=scene,
        scene_source=src,
        scene_confidence=conf,
        params=params,
        suggestions=suggestions,
        interpretation=interpretation,
        partial=partial,
        thumb_bytes=thumb,
        exif_raw=exif.exif_raw,
    )

from enum import Enum

from pydantic import BaseModel, Field


class ParamSource(str, Enum):
    exif = "exif"
    ai = "ai"
    inferred = "inferred"


class ParamField(BaseModel):
    value: float | str | bool | None
    unit: str | None = None
    source: ParamSource
    confidence: float = Field(ge=0.0, le=1.0)


class AnalysisParams(BaseModel):
    aperture: ParamField | None = None
    shutter_speed: ParamField | None = None
    iso: ParamField | None = None
    focal_length: ParamField | None = None
    focal_length_35mm: ParamField | None = None
    exposure_bias: ParamField | None = None
    white_balance: ParamField | None = None
    flash: ParamField | None = None
    camera_make: ParamField | None = None
    camera_model: ParamField | None = None
    lens_model: ParamField | None = None

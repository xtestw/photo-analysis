from pydantic import BaseModel, Field

from app.schemas.param import AnalysisParams


class LightingProfile(BaseModel):
    type: str = Field(description="front|side|back|diffused|night|unknown")
    brightness: str = Field(description="under|normal|over")
    contrast: str = Field(description="low|normal|high")
    color_temp: str = Field(description="cool|neutral|warm")


class ReferenceProfile(BaseModel):
    params: AnalysisParams
    scene: str
    scene_source: str
    scene_confidence: float
    lighting: LightingProfile
    target_look_summary: str
    interpretation: str
    summary_source: str = "rules"

from uuid import UUID

from pydantic import BaseModel, Field

from app.schemas.param import AnalysisParams
from app.schemas.reference import ReferenceProfile
from app.schemas.shoot_context import GearProfile, ShootingContext


class SuggestionBlock(BaseModel):
    device_tier: str
    label: str
    ranges: dict
    tips: list[str]


class AnalysisResponse(BaseModel):
    id: UUID
    status: str
    scene: str
    scene_source: str
    scene_confidence: float
    params: AnalysisParams
    suggestions: list[SuggestionBlock]
    interpretation: str
    partial: bool
    thumb_url: str
    reference_profile: ReferenceProfile | None = None
    has_shoot_plan: bool = False
    saved_shooting_context: ShootingContext | None = None
    saved_gear_profile: GearProfile | None = None
    reference_captured_at: str | None = None


class ScenePatchRequest(BaseModel):
    scene: str = Field(
        pattern="^(portrait|landscape|night|street|macro|sports|food|general)$"
    )

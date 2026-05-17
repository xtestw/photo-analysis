from datetime import datetime

from pydantic import BaseModel, Field

from app.schemas.shoot_context import GearProfile


class GearSyncBody(BaseModel):
    profiles: list[GearProfile] = Field(default_factory=list)
    active_gear_id: str | None = None


class GearSyncResponse(BaseModel):
    profiles: list[GearProfile]
    active_gear_id: str | None = None
    synced_at: datetime | None = None

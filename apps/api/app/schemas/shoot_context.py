from pydantic import BaseModel, Field


class LocationInput(BaseModel):
    lat: float = Field(ge=-90, le=90)
    lon: float = Field(ge=-180, le=180)
    label: str = ""


class WeatherSummary(BaseModel):
    summary: str = ""
    cloud_cover: float | None = None
    source: str = "api"


class ShootingContext(BaseModel):
    date: str
    time_of_day: str
    location: LocationInput
    lighting_override: list[str] = Field(default_factory=list)
    weather: WeatherSummary | None = None
    ev_delta_vs_clear: float = 0.0


class GearBody(BaseModel):
    brand: str = ""
    model: str = ""
    sensor_format: str = Field(pattern="^(phone|m43|aps_c|full_frame|medium_format)$")
    iso_performance: str = Field(default="normal", pattern="^(good|normal|poor)$")


class GearLens(BaseModel):
    name: str = ""
    focal_length_mm: float = Field(gt=0, le=2000)
    max_aperture: float = Field(gt=0, le=32)
    zoom: bool = False


class GearProfile(BaseModel):
    id: str = ""
    body: GearBody
    lens: GearLens


class StyleIntent(BaseModel):
    scene: str = Field(
        pattern="^(portrait|landscape|night|street|macro|sports|food|general)$"
    )
    style_tags: list[str] = Field(default_factory=list)
    description: str = ""


class ShootPlanRequest(BaseModel):
    shooting_context: ShootingContext
    gear_profile: GearProfile


class OutingPlanRequest(BaseModel):
    style_intent: StyleIntent
    shooting_context: ShootingContext
    gear_profile: GearProfile


class InferStyleTagsRequest(BaseModel):
    scene: str = Field(
        pattern="^(portrait|landscape|night|street|macro|sports|food|general)$"
    )
    description: str = ""


class InferStyleTagsResponse(BaseModel):
    style_tags: list[str] = Field(default_factory=list)
    llm_available: bool = False

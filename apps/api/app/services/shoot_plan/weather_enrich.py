from datetime import datetime

from app.schemas.shoot_context import ShootingContext
from app.services.shoot_plan.context_defaults import apply_shooting_defaults
from app.services.weather.factory import get_weather_adapter


async def enrich_shooting_context(ctx: ShootingContext) -> ShootingContext:
    """拉取天气并在未选手动光照时补全 lighting_override。"""
    if ctx.weather and ctx.weather.source != "manual_fallback" and ctx.weather.summary:
        return apply_shooting_defaults(ctx)
    adapter = get_weather_adapter()
    when = datetime.strptime(ctx.date, "%Y-%m-%d")
    summary = await adapter.get_conditions(ctx.location.lat, ctx.location.lon, when)
    ctx = ctx.model_copy(update={"weather": summary})
    return apply_shooting_defaults(ctx)

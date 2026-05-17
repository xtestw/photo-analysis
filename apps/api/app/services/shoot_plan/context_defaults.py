from app.schemas.shoot_context import ShootingContext, WeatherSummary


def lighting_tags_from_weather(weather: WeatherSummary | None) -> list[str]:
    if not weather or not weather.summary:
        return ["cloudy"]
    summary = weather.summary
    if "晴" in summary:
        return ["sunny"]
    if "阴" in summary:
        return ["overcast"]
    if "云" in summary:
        return ["cloudy"]
    return ["cloudy"]


def apply_shooting_defaults(ctx: ShootingContext) -> ShootingContext:
    """天气拉取后，若用户未选手动光照，则按天气摘要自动推断。"""
    if ctx.lighting_override:
        return ctx
    tags = lighting_tags_from_weather(ctx.weather)
    return ctx.model_copy(update={"lighting_override": tags})

from app.schemas.shoot_context import ShootingContext, WeatherSummary
from app.services.shoot_plan.context_defaults import apply_shooting_defaults, lighting_tags_from_weather


def test_lighting_from_weather_sunny():
    tags = lighting_tags_from_weather(WeatherSummary(summary="晴", cloud_cover=0.1))
    assert tags == ["sunny"]


def test_apply_defaults_when_override_empty():
    ctx = ShootingContext(
        date="2026-05-16",
        time_of_day="afternoon",
        location={"lat": 31.0, "lon": 121.0, "label": "上海"},
        lighting_override=[],
        weather=WeatherSummary(summary="阴", cloud_cover=0.9),
    )
    out = apply_shooting_defaults(ctx)
    assert out.lighting_override == ["overcast"]

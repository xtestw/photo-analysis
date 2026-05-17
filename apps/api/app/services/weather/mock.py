from datetime import datetime

from app.schemas.shoot_context import WeatherSummary
from app.services.weather.base import WeatherAdapter


class MockWeatherAdapter(WeatherAdapter):
    async def get_conditions(
        self, lat: float, lon: float, when: datetime
    ) -> WeatherSummary:
        return WeatherSummary(summary="多云", cloud_cover=0.6, source="api")

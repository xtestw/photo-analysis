from datetime import datetime

import httpx

from app.schemas.shoot_context import WeatherSummary
from app.services.weather.base import WeatherAdapter


class OpenMeteoAdapter(WeatherAdapter):
    async def get_conditions(
        self, lat: float, lon: float, when: datetime
    ) -> WeatherSummary:
        url = "https://api.open-meteo.com/v1/forecast"
        params = {
            "latitude": lat,
            "longitude": lon,
            "hourly": "cloudcover",
            "timezone": "auto",
            "forecast_days": 1,
        }
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                resp = await client.get(url, params=params)
                resp.raise_for_status()
                data = resp.json()
            hourly = data.get("hourly", {})
            times = hourly.get("time", [])
            covers = hourly.get("cloudcover", [])
            hour_key = when.strftime("%Y-%m-%dT%H:00")
            cover = 50.0
            if hour_key in times:
                idx = times.index(hour_key)
                cover = float(covers[idx])
            elif covers:
                cover = float(covers[0])
            cloud = cover / 100.0
            summary = "晴" if cloud < 0.2 else "多云" if cloud < 0.7 else "阴"
            return WeatherSummary(summary=summary, cloud_cover=cloud, source="api")
        except Exception:
            return WeatherSummary(summary="", cloud_cover=None, source="manual_fallback")

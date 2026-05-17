from app.config import settings
from app.services.weather.base import WeatherAdapter
from app.services.weather.mock import MockWeatherAdapter
from app.services.weather.open_meteo import OpenMeteoAdapter


def get_weather_adapter() -> WeatherAdapter:
    if settings.weather_adapter == "open_meteo":
        return OpenMeteoAdapter()
    return MockWeatherAdapter()

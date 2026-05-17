from abc import ABC, abstractmethod
from datetime import datetime

from app.schemas.shoot_context import WeatherSummary


class WeatherAdapter(ABC):
    @abstractmethod
    async def get_conditions(
        self, lat: float, lon: float, when: datetime
    ) -> WeatherSummary: ...

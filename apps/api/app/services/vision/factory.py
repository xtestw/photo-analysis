import logging

from app.config import settings
from app.services.vision.base import VisionAdapter
from app.services.vision.http_adapter import HttpVisionAdapter
from app.services.vision.mock import MockVisionAdapter

logger = logging.getLogger(__name__)


def create_vision_adapter() -> VisionAdapter:
    adapter = settings.vision_adapter.lower()
    if adapter == "http":
        if not settings.vision_api_key:
            logger.warning("VISION_API_KEY not set, falling back to mock vision adapter")
            return MockVisionAdapter()
        return HttpVisionAdapter()
    if adapter != "mock":
        logger.warning("Unknown VISION_ADAPTER=%s, using mock", adapter)
    return MockVisionAdapter()

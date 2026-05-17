import redis

from app.config import settings

try:
    _redis = redis.from_url(settings.redis_url, decode_responses=True)
    _redis.ping()
except Exception:
    import fakeredis

    _redis = fakeredis.FakeRedis(decode_responses=True)
from app.models.db import get_db
from app.services.rate_limit import RateLimitService
from app.services.session_service import SessionService
from app.services.storage.local import LocalStorage
from app.services.vision.factory import create_vision_adapter

_storage = LocalStorage(
    settings.local_storage_path,
    public_base_url=f"{settings.public_api_url.rstrip('/')}/files",
)
_vision = create_vision_adapter()
_rate_limit = RateLimitService(_redis, settings.daily_analysis_limit)
_session_service = SessionService(_redis, settings.session_ttl_hours)


def get_redis():
    return _redis


def get_storage():
    return _storage


def get_vision():
    return _vision


def get_rate_limit():
    return _rate_limit


def get_session_service():
    return _session_service


__all__ = ["get_db", "get_redis", "get_storage", "get_vision", "get_rate_limit", "get_session_service"]

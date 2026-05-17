from datetime import date


class RateLimitExceeded(Exception):
    pass


class RateLimitService:
    def __init__(self, redis_client, daily_limit: int):
        self.redis = redis_client
        self.daily_limit = daily_limit

    def check_and_increment(self, session_id: str) -> None:
        key = f"ratelimit:{session_id}:{date.today().isoformat()}"
        count = self.redis.incr(key)
        if count == 1:
            self.redis.expire(key, 86400)
        if count > self.daily_limit:
            raise RateLimitExceeded()

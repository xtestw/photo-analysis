import fakeredis

from app.services.rate_limit import RateLimitExceeded, RateLimitService


def test_rate_limit_blocks_after_limit():
    r = fakeredis.FakeRedis(decode_responses=True)
    svc = RateLimitService(r, daily_limit=2)
    svc.check_and_increment("sess-1")
    svc.check_and_increment("sess-1")
    try:
        svc.check_and_increment("sess-1")
        assert False, "should raise"
    except RateLimitExceeded:
        pass

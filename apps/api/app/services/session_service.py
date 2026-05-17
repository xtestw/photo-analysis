import uuid
from datetime import datetime, timedelta

from sqlalchemy.orm import Session as OrmSession

from app.models.session import Session


class SessionService:
    def __init__(self, redis_client, ttl_hours: int):
        self.redis = redis_client
        self.ttl_hours = ttl_hours

    def ttl_delta(self) -> timedelta:
        return timedelta(hours=self.ttl_hours)

    def touch(self, session_id: uuid.UUID) -> None:
        self.redis.setex(f"session:{session_id}:seen", self.ttl_hours * 3600, "1")

    def get_or_create(
        self, db: OrmSession, session_id: uuid.UUID | None, fingerprint: str | None = None
    ) -> Session:
        now = datetime.utcnow()
        expires = now + self.ttl_delta()
        if session_id:
            existing = db.get(Session, session_id)
            if existing:
                existing.expires_at = expires
                db.commit()
                self.touch(session_id)
                return existing
        row = Session(
            id=session_id or uuid.uuid4(),
            client_fingerprint=fingerprint,
            created_at=now,
            expires_at=expires,
        )
        db.add(row)
        db.commit()
        row_id = row.id
        self.touch(row_id)
        loaded = db.get(Session, row_id)
        return loaded if loaded is not None else row

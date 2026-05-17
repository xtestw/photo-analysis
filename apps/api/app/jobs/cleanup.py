from datetime import datetime

from sqlalchemy import select

from app.config import settings
from app.models.analysis import Analysis
from app.models.db import SessionLocal
from app.services.storage.local import LocalStorage


def cleanup_expired() -> int:
    storage = LocalStorage(
        settings.local_storage_path,
        public_base_url=f"{settings.public_api_url.rstrip('/')}/files",
    )
    db = SessionLocal()
    now = datetime.utcnow()
    rows = db.scalars(select(Analysis).where(Analysis.expires_at < now)).all()
    count = 0
    for row in rows:
        storage.delete(row.image_key)
        storage.delete(row.thumb_key)
        db.delete(row)
        count += 1
    db.commit()
    db.close()
    return count


if __name__ == "__main__":
    removed = cleanup_expired()
    print(f"Removed {removed} expired analyses")

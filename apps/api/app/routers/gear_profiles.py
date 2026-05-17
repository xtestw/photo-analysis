import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy.orm import Session as OrmSession

from app.deps import get_db, get_session_service
from app.models.session import Session
from app.schemas.gear_sync import GearSyncBody, GearSyncResponse
from app.schemas.shoot_context import GearProfile
from app.services.session_service import SessionService

router = APIRouter(prefix="/v1")


def _session_from_header(
    db: OrmSession, sessions: SessionService, x_session_id: str
) -> Session:
    try:
        sid = uuid.UUID(x_session_id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail="无效的 X-Session-Id") from e
    return sessions.get_or_create(db, sid)


@router.get("/sessions/me/gear", response_model=GearSyncResponse)
def get_session_gear(
    x_session_id: str | None = Header(default=None, alias="X-Session-Id"),
    db: OrmSession = Depends(get_db),
    sessions: SessionService = Depends(get_session_service),
):
    if not x_session_id:
        raise HTTPException(status_code=400, detail="缺少 X-Session-Id")
    row = _session_from_header(db, sessions, x_session_id)
    raw = row.gear_profiles or []
    profiles = [GearProfile.model_validate(p) for p in raw]
    return GearSyncResponse(
        profiles=profiles,
        active_gear_id=row.active_gear_id,
        synced_at=row.created_at,
    )


@router.put("/sessions/me/gear", response_model=GearSyncResponse)
def put_session_gear(
    body: GearSyncBody,
    x_session_id: str | None = Header(default=None, alias="X-Session-Id"),
    db: OrmSession = Depends(get_db),
    sessions: SessionService = Depends(get_session_service),
):
    if not x_session_id:
        raise HTTPException(status_code=400, detail="缺少 X-Session-Id")
    row = _session_from_header(db, sessions, x_session_id)
    row.gear_profiles = [p.model_dump(mode="json") for p in body.profiles]
    row.active_gear_id = body.active_gear_id
    db.commit()
    return GearSyncResponse(
        profiles=body.profiles,
        active_gear_id=body.active_gear_id,
        synced_at=datetime.utcnow(),
    )

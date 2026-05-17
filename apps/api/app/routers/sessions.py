import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session as OrmSession

from app.deps import get_db, get_session_service, get_storage
from app.models.analysis import Analysis
from app.routers.analyses import _to_response
from app.schemas.analysis import AnalysisResponse
from app.services.session_service import SessionService
from app.services.storage.base import StorageBackend

router = APIRouter(prefix="/v1")


@router.get("/sessions/me/analyses", response_model=list[AnalysisResponse])
def list_session_analyses(
    limit: int = 10,
    x_session_id: str | None = Header(default=None, alias="X-Session-Id"),
    db: OrmSession = Depends(get_db),
    storage: StorageBackend = Depends(get_storage),
    sessions: SessionService = Depends(get_session_service),
):
    if not x_session_id:
        raise HTTPException(status_code=400, detail="缺少 X-Session-Id")
    try:
        sid = uuid.UUID(x_session_id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail="无效的 X-Session-Id") from e

    sessions.touch(sid)
    now = datetime.utcnow()
    stmt = (
        select(Analysis)
        .where(Analysis.session_id == sid, Analysis.expires_at >= now)
        .order_by(Analysis.created_at.desc())
        .limit(min(limit, 10))
    )
    rows = db.scalars(stmt).all()
    return [_to_response(r, storage) for r in rows]

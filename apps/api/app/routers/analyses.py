import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, File, Header, HTTPException, Request, Response, UploadFile
from sqlalchemy.orm import Session as OrmSession

from app.deps import (
    get_db,
    get_rate_limit,
    get_session_service,
    get_storage,
    get_vision,
)
from app.models.analysis import Analysis
from app.schemas.analysis import AnalysisResponse, ScenePatchRequest, SuggestionBlock
from app.schemas.param import AnalysisParams
from app.schemas.reference import ReferenceProfile
from app.services.exif.datetime import captured_at_from_exif_raw
from app.services.llm.polish import polish_target_look_summary
from app.services.reference.builder import build_reference_profile
from app.services.shoot_plan.context_store import unpack_stored_context
from app.services.shoot_plan.engine import build_shoot_plan
from app.services.pipeline.preprocess import PreprocessError, validate_upload
from app.services.pipeline.runner import run_analysis
from app.services.rate_limit import RateLimitExceeded
from app.services.session_service import SessionService
from app.services.storage.base import StorageBackend
from app.services.suggestions.engine import build_suggestions
from app.services.suggestions.interpreter import build_interpretation
from app.config import settings

router = APIRouter(prefix="/v1")


def _to_response(row: Analysis, storage: StorageBackend) -> AnalysisResponse:
    ref = None
    if row.reference_profile:
        ref = ReferenceProfile.model_validate(row.reference_profile)
    saved_ctx = None
    saved_gear = None
    if row.shoot_context:
        saved_ctx, saved_gear = unpack_stored_context(row.shoot_context)
    return AnalysisResponse(
        id=row.id,
        status=row.status,
        scene=row.scene,
        scene_source=row.scene_source,
        scene_confidence=row.scene_confidence,
        params=AnalysisParams.model_validate(row.params),
        suggestions=[SuggestionBlock.model_validate(s) for s in row.suggestions],
        interpretation=row.interpretation,
        partial=row.partial,
        thumb_url=storage.signed_url(row.thumb_key),
        reference_profile=ref,
        has_shoot_plan=bool(row.shoot_plan),
        saved_shooting_context=saved_ctx,
        saved_gear_profile=saved_gear,
        reference_captured_at=captured_at_from_exif_raw(row.exif_raw),
    )


@router.post("/analyses", response_model=AnalysisResponse, status_code=201)
async def create_analysis(
    request: Request,
    response: Response,
    file: UploadFile = File(...),
    x_session_id: str | None = Header(default=None, alias="X-Session-Id"),
    db: OrmSession = Depends(get_db),
    storage: StorageBackend = Depends(get_storage),
    vision=Depends(get_vision),
    rate_limit=Depends(get_rate_limit),
    sessions: SessionService = Depends(get_session_service),
):
    raw = await file.read()
    try:
        content_type = validate_upload(
            file.content_type, len(raw), settings.max_upload_mb, raw, file.filename
        )
    except PreprocessError as e:
        raise HTTPException(status_code=e.status_code, detail=e.message) from e

    sid = uuid.UUID(x_session_id) if x_session_id else None
    client_ip = request.client.host if request.client else "unknown"
    try:
        session = sessions.get_or_create(db, sid)
        rate_limit.check_and_increment(f"ip:{client_ip}")
        rate_limit.check_and_increment(str(session.id))
    except RateLimitExceeded as e:
        raise HTTPException(status_code=429, detail="今日分析次数已达上限") from e
    except ValueError as e:
        raise HTTPException(status_code=400, detail="无效的 X-Session-Id") from e

    response.headers["X-Session-Id"] = str(session.id)

    try:
        result = await run_analysis(raw, vision)
    except PreprocessError as e:
        raise HTTPException(status_code=e.status_code, detail=e.message) from e
    except Exception as e:
        raise HTTPException(status_code=503, detail="服务繁忙，请稍后重试") from e

    analysis_id = uuid.uuid4()
    image_key = f"{session.id}/{analysis_id}_orig"
    thumb_key = f"{session.id}/{analysis_id}_thumb"
    storage.put(image_key, raw, content_type)
    storage.put(thumb_key, result.thumb_bytes, "image/jpeg")

    expires = session.expires_at
    ref_profile = build_reference_profile(
        params=result.params.model_dump(mode="json"),
        scene=result.scene,
        scene_source=result.scene_source,
        scene_confidence=result.scene_confidence,
        interpretation=result.interpretation,
    )
    ref_profile = await polish_target_look_summary(result.thumb_bytes, ref_profile)
    row = Analysis(
        id=analysis_id,
        session_id=session.id,
        status="completed",
        scene=result.scene,
        scene_source=result.scene_source,
        scene_confidence=result.scene_confidence,
        params=result.params.model_dump(mode="json"),
        suggestions=[s.model_dump(mode="json") for s in result.suggestions],
        interpretation=result.interpretation,
        exif_raw=result.exif_raw,
        image_key=image_key,
        thumb_key=thumb_key,
        partial=result.partial,
        reference_profile=ref_profile.model_dump(mode="json"),
        expires_at=expires,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return _to_response(row, storage)


@router.get("/analyses/{analysis_id}", response_model=AnalysisResponse)
def get_analysis(
    analysis_id: uuid.UUID,
    db: OrmSession = Depends(get_db),
    storage: StorageBackend = Depends(get_storage),
):
    row = db.get(Analysis, analysis_id)
    if not row or row.expires_at < datetime.utcnow():
        raise HTTPException(status_code=404, detail="记录已过期")
    return _to_response(row, storage)


@router.patch("/analyses/{analysis_id}/scene", response_model=AnalysisResponse)
def patch_scene(
    analysis_id: uuid.UUID,
    body: ScenePatchRequest,
    db: OrmSession = Depends(get_db),
    storage: StorageBackend = Depends(get_storage),
):
    row = db.get(Analysis, analysis_id)
    if not row or row.expires_at < datetime.utcnow():
        raise HTTPException(status_code=404, detail="记录已过期")
    params = AnalysisParams.model_validate(row.params)
    suggestions = build_suggestions(body.scene, params)
    row.scene = body.scene
    row.scene_source = "user"
    row.scene_confidence = 1.0
    row.suggestions = [s.model_dump(mode="json") for s in suggestions]
    row.interpretation = build_interpretation(params)
    row.reference_profile = build_reference_profile(
        params=row.params,
        scene=row.scene,
        scene_source=row.scene_source,
        scene_confidence=row.scene_confidence,
        interpretation=row.interpretation,
    ).model_dump(mode="json")

    if row.shoot_context and row.reference_profile:
        ctx, gear = unpack_stored_context(row.shoot_context)
        if gear:
            ref = ReferenceProfile.model_validate(row.reference_profile)
            plan = build_shoot_plan(
                reference_profile=ref,
                style_intent=None,
                shooting_context=ctx,
                gear=gear,
            )
            row.shoot_plan = plan.model_dump(mode="json")

    db.commit()
    db.refresh(row)
    return _to_response(row, storage)

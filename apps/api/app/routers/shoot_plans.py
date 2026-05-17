import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, Header, HTTPException, Request
from sqlalchemy.orm import Session as OrmSession

from app.deps import get_db, get_rate_limit
from app.models.analysis import Analysis
from app.schemas.reference import ReferenceProfile
from app.schemas.shoot_context import (
    InferStyleTagsRequest,
    InferStyleTagsResponse,
    OutingPlanRequest,
    ShootPlanRequest,
    ShootingContext,
)
from app.schemas.shoot_plan import ShootPlan
from app.services.rate_limit import RateLimitExceeded
from app.services.shoot_plan.context_defaults import apply_shooting_defaults
from app.services.shoot_plan.context_store import pack_stored_context
from app.services.llm.client import llm_polish_available
from app.services.llm.polish import infer_style_tags_from_description, polish_shoot_plan_post
from app.services.shoot_plan.engine import build_shoot_plan
from app.services.shoot_plan.weather_enrich import enrich_shooting_context

router = APIRouter(prefix="/v1")


def _finalize_context(ctx: ShootingContext) -> ShootingContext:
    ctx = apply_shooting_defaults(ctx)
    if not ctx.lighting_override:
        raise HTTPException(
            status_code=400,
            detail="无法推断光照条件，请选择一项光照标签",
        )
    return ctx


@router.post("/analyses/{analysis_id}/shoot-plan", response_model=ShootPlan)
async def create_shoot_plan(
    analysis_id: uuid.UUID,
    body: ShootPlanRequest,
    request: Request,
    x_session_id: str | None = Header(default=None, alias="X-Session-Id"),
    db: OrmSession = Depends(get_db),
    rate_limit=Depends(get_rate_limit),
):
    row = db.get(Analysis, analysis_id)
    if not row or row.expires_at < datetime.utcnow():
        raise HTTPException(status_code=404, detail="记录已过期")
    if row.status != "completed":
        raise HTTPException(status_code=409, detail="分析尚未完成")
    if not row.reference_profile:
        raise HTTPException(status_code=409, detail="参考片分析未完成")

    client_ip = request.client.host if request.client else "unknown"
    try:
        if x_session_id:
            rate_limit.check_and_increment(f"ip:{client_ip}")
            rate_limit.check_and_increment(x_session_id)
    except RateLimitExceeded as e:
        raise HTTPException(status_code=429, detail="今日分析次数已达上限") from e

    ctx = _finalize_context(await enrich_shooting_context(body.shooting_context))

    ref = ReferenceProfile.model_validate(row.reference_profile)
    plan = build_shoot_plan(
        reference_profile=ref,
        style_intent=None,
        shooting_context=ctx,
        gear=body.gear_profile,
    )
    plan = await polish_shoot_plan_post(plan)

    row.shoot_context = pack_stored_context(ctx, body.gear_profile)
    row.shoot_plan = plan.model_dump(mode="json")
    db.commit()
    return plan


@router.get("/analyses/{analysis_id}/shoot-plan", response_model=ShootPlan)
def get_shoot_plan(
    analysis_id: uuid.UUID,
    db: OrmSession = Depends(get_db),
):
    row = db.get(Analysis, analysis_id)
    if not row or row.expires_at < datetime.utcnow():
        raise HTTPException(status_code=404, detail="记录已过期")
    if not row.shoot_plan:
        raise HTTPException(status_code=404, detail="尚未生成拍摄方案")
    return ShootPlan.model_validate(row.shoot_plan)


@router.post("/shoot-context/preview", response_model=ShootingContext)
async def preview_shoot_context(body: ShootingContext) -> ShootingContext:
    """生成方案前预检：拉取天气并推断光照（不消耗 shoot-plan 限额）。"""
    return await enrich_shooting_context(body)


@router.post("/style-intent/infer-tags", response_model=InferStyleTagsResponse)
async def infer_style_tags(body: InferStyleTagsRequest) -> InferStyleTagsResponse:
    """根据文字描述推断风格标签（需开启 LLM 润色；不消耗 shoot-plan 限额）。"""
    available = llm_polish_available()
    if not available or not body.description.strip():
        return InferStyleTagsResponse(style_tags=[], llm_available=available)
    tags = await infer_style_tags_from_description(body.description, body.scene)
    return InferStyleTagsResponse(style_tags=tags, llm_available=True)


@router.post("/shoot-plans/outing", response_model=ShootPlan)
async def create_outing_plan(
    body: OutingPlanRequest,
    request: Request,
    rate_limit=Depends(get_rate_limit),
):
    client_ip = request.client.host if request.client else "unknown"
    try:
        rate_limit.check_and_increment(f"ip:{client_ip}")
    except RateLimitExceeded as e:
        raise HTTPException(status_code=429, detail="今日分析次数已达上限") from e

    ctx = _finalize_context(await enrich_shooting_context(body.shooting_context))

    style = body.style_intent
    if style.description.strip():
        extra = await infer_style_tags_from_description(style.description, style.scene)
        if extra:
            merged = list(dict.fromkeys([*style.style_tags, *extra]))
            style = style.model_copy(update={"style_tags": merged})

    plan = build_shoot_plan(
        reference_profile=None,
        style_intent=style,
        shooting_context=ctx,
        gear=body.gear_profile,
    )
    return await polish_shoot_plan_post(plan)

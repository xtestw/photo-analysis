from fastapi import APIRouter

from app.config import settings
from app.services.llm.client import llm_polish_available

router = APIRouter(prefix="/v1")


@router.get("/config")
def public_config():
    """前端展示用：能力开关（不含密钥）。"""
    return {
        "llm_polish": llm_polish_available(),
        "weather_adapter": settings.weather_adapter,
        "vision_adapter": settings.vision_adapter,
        "gear_cloud_sync": True,
    }

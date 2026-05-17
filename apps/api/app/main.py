from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import settings
from app.models.db import Base, engine
from app.routers.analyses import router as analyses_router
from app.routers.config import router as config_router
from app.routers.gear_profiles import router as gear_profiles_router
from app.routers.health import router as health_router
from app.routers.sessions import router as sessions_router
from app.routers.shoot_plans import router as shoot_plans_router


@asynccontextmanager
async def lifespan(_app: FastAPI):
    if settings.database_url.startswith("sqlite"):
        Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(title="Photo Analysis API", version="0.1.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.cors_origins.split(",")],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(health_router)
app.include_router(config_router)
app.include_router(gear_profiles_router)
app.include_router(analyses_router)
app.include_router(sessions_router)
app.include_router(shoot_plans_router)

if settings.storage_backend == "local":
    upload_path = Path(settings.local_storage_path)
    upload_path.mkdir(parents=True, exist_ok=True)
    app.mount("/files", StaticFiles(directory=str(upload_path)), name="files")

# Photo Analysis MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 交付摄影参数分析 MVP：Web 上传照片 → API 反推 EXIF/AI 参数 → 场景化五档设备建议 → 匿名会话历史（72h TTL）。

**Architecture:** 前后端分离 monorepo。FastAPI 同步分析流水线（EXIF → 场景 → 可选视觉补全 → YAML 规则引擎）。Next.js 响应式 Web 通过 REST + `X-Session-Id` 交互。PostgreSQL 存元数据，Redis 限流/会话，MinIO（本地）/ OSS（生产）存图。

**Tech Stack:** Python 3.12, FastAPI, SQLAlchemy 2, Alembic, Redis, PostgreSQL 16, Pillow, piexif, Pydantic v2, pytest; Next.js 14, TypeScript, Tailwind CSS, Playwright; Docker Compose.

**Spec:** `docs/superpowers/specs/2026-05-15-photo-analysis-design.md`

---

## File Structure（实施前锁定）

```
photo-analysis/
├── apps/
│   ├── api/
│   │   ├── pyproject.toml
│   │   ├── alembic.ini
│   │   ├── alembic/versions/
│   │   ├── app/
│   │   │   ├── main.py                 # FastAPI app, CORS, routers
│   │   │   ├── config.py               # Settings from env
│   │   │   ├── deps.py                 # DB session, redis, storage
│   │   │   ├── models/
│   │   │   │   ├── db.py               # SQLAlchemy Session, Base
│   │   │   │   ├── session.py          # Session ORM
│   │   │   │   └── analysis.py         # Analysis ORM
│   │   │   ├── schemas/
│   │   │   │   ├── param.py            # ParamField, AnalysisResult
│   │   │   │   └── analysis.py         # API request/response
│   │   │   ├── routers/
│   │   │   │   ├── health.py
│   │   │   │   ├── analyses.py
│   │   │   │   └── sessions.py
│   │   │   ├── services/
│   │   │   │   ├── storage/
│   │   │   │   │   ├── base.py
│   │   │   │   │   ├── local.py        # dev: filesystem
│   │   │   │   │   └── s3.py           # prod: OSS/S3 compatible
│   │   │   │   ├── session_service.py
│   │   │   │   ├── rate_limit.py
│   │   │   │   ├── pipeline/
│   │   │   │   │   ├── runner.py       # orchestrates stages
│   │   │   │   │   └── preprocess.py
│   │   │   │   ├── exif/
│   │   │   │   │   └── parser.py
│   │   │   │   ├── scene/
│   │   │   │   │   ├── exif_rules.py   # YAML-driven
│   │   │   │   │   └── detector.py     # exif first, else vision
│   │   │   │   ├── vision/
│   │   │   │   │   ├── base.py
│   │   │   │   │   ├── mock.py         # dev/test default
│   │   │   │   │   └── http_adapter.py # pluggable prod API
│   │   │   │   └── suggestions/
│   │   │   │       ├── engine.py
│   │   │   │       └── interpreter.py  # compare tips vs actual
│   │   │   └── jobs/
│   │   │       └── cleanup.py          # expire analyses + files
│   │   └── tests/
│   │       ├── conftest.py
│   │       ├── unit/
│   │       ├── integration/
│   │       └── fixtures/
│   └── web/
│       ├── package.json
│       ├── app/
│       │   ├── layout.tsx
│       │   ├── page.tsx                # upload home
│       │   └── analyses/[id]/page.tsx  # result
│       ├── components/
│       │   ├── UploadDropzone.tsx
│       │   ├── ParamCard.tsx
│       │   ├── SceneSelect.tsx
│       │   ├── DeviceTierTabs.tsx
│       │   └── HistoryList.tsx
│       ├── lib/
│       │   ├── api.ts
│       │   ├── session.ts
│       │   └── types.ts                # generated or hand-written
│       └── e2e/
│           └── upload.spec.ts
├── config/
│   └── rules/
│       ├── scene_exif_rules.yaml
│       └── suggestion_rules.yaml
├── fixtures/images/                    # test sample photos
├── docker-compose.yml
├── .env.example
└── Makefile                            # dev shortcuts
```

---

### Task 1: Monorepo 脚手架与 Docker 本地栈

**Files:**
- Create: `docker-compose.yml`, `.env.example`, `Makefile`, `.gitignore`

- [ ] **Step 1: 初始化 git 与根 `.gitignore`**

```gitignore
# .gitignore (root excerpt)
.env
__pycache__/
*.pyc
.venv/
node_modules/
.next/
dist/
uploads/
*.db
.DS_Store
```

Run: `cd /Users/xuwei/xtestw/ai-projects/photo-analysis && git init`

- [ ] **Step 2: 创建 `docker-compose.yml`**

```yaml
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: photo
      POSTGRES_PASSWORD: photo
      POSTGRES_DB: photo_analysis
    ports: ["5432:5432"]
    volumes: [pgdata:/var/lib/postgresql/data]

  redis:
    image: redis:7-alpine
    ports: ["6379:6379"]

  minio:
    image: minio/minio:latest
    command: server /data --console-address ":9001"
    environment:
      MINIO_ROOT_USER: minio
      MINIO_ROOT_PASSWORD: minio12345
    ports: ["9000:9000", "9001:9001"]
    volumes: [miniodata:/data]

volumes:
  pgdata:
  miniodata:
```

- [ ] **Step 3: 创建 `.env.example`**

```bash
DATABASE_URL=postgresql+psycopg://photo:photo@localhost:5432/photo_analysis
REDIS_URL=redis://localhost:6379/0
STORAGE_BACKEND=local
LOCAL_STORAGE_PATH=./uploads
# STORAGE_BACKEND=s3 时使用
S3_ENDPOINT=http://localhost:9000
S3_ACCESS_KEY=minio
S3_SECRET_KEY=minio12345
S3_BUCKET=photo-analysis
VISION_ADAPTER=mock
DAILY_ANALYSIS_LIMIT=20
SESSION_TTL_HOURS=72
MAX_UPLOAD_MB=20
```

- [ ] **Step 4: 启动依赖并验证**

Run: `docker compose up -d && docker compose ps`
Expected: postgres, redis, minio 均为 running

- [ ] **Step 5: Commit**

```bash
git add .gitignore docker-compose.yml .env.example Makefile
git commit -m "chore: add docker compose and env template for local dev"
```

---

### Task 2: FastAPI 项目骨架与健康检查

**Files:**
- Create: `apps/api/pyproject.toml`, `apps/api/app/main.py`, `apps/api/app/config.py`, `apps/api/app/routers/health.py`, `apps/api/tests/conftest.py`, `apps/api/tests/integration/test_health.py`

- [ ] **Step 1: 写失败的健康检查集成测试**

```python
# apps/api/tests/integration/test_health.py
from httpx import ASGITransport, AsyncClient
from app.main import app

async def test_health_returns_ok():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        resp = await client.get("/v1/health")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok"}
```

- [ ] **Step 2: 运行测试确认失败**

Run: `cd apps/api && python -m venv .venv && source .venv/bin/activate && pip install -e ".[dev]" && pytest tests/integration/test_health.py -v`
Expected: FAIL（模块不存在）

- [ ] **Step 3: 创建 `pyproject.toml`**

```toml
[project]
name = "photo-analysis-api"
version = "0.1.0"
requires-python = ">=3.12"
dependencies = [
  "fastapi>=0.115.0",
  "uvicorn[standard]>=0.32.0",
  "pydantic-settings>=2.6.0",
  "sqlalchemy>=2.0.36",
  "psycopg[binary]>=3.2.0",
  "alembic>=1.14.0",
  "redis>=5.2.0",
  "httpx>=0.28.0",
  "python-multipart>=0.0.17",
  "pillow>=11.0.0",
  "piexif>=1.1.3",
  "pyyaml>=6.0.2",
  "boto3>=1.35.0",
]

[project.optional-dependencies]
dev = ["pytest>=8.3.0", "pytest-asyncio>=0.24.0"]

[tool.pytest.ini_options]
asyncio_mode = "auto"
testpaths = ["tests"]
```

- [ ] **Step 4: 实现 `config.py` 与 `main.py`**

```python
# apps/api/app/config.py
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    database_url: str = "postgresql+psycopg://photo:photo@localhost:5432/photo_analysis"
    redis_url: str = "redis://localhost:6379/0"
    storage_backend: str = "local"
    local_storage_path: str = "./uploads"
    vision_adapter: str = "mock"
    daily_analysis_limit: int = 20
    session_ttl_hours: int = 72
    max_upload_mb: int = 20
    cors_origins: str = "http://localhost:3000"

    class Config:
        env_file = ".env"

settings = Settings()
```

```python
# apps/api/app/main.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.routers.health import router as health_router

app = FastAPI(title="Photo Analysis API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins.split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(health_router)
```

```python
# apps/api/app/routers/health.py
from fastapi import APIRouter

router = APIRouter(prefix="/v1")

@router.get("/health")
def health():
    return {"status": "ok"}
```

- [ ] **Step 5: 运行测试通过**

Run: `pytest tests/integration/test_health.py -v`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add apps/api/
git commit -m "feat(api): scaffold FastAPI app with health endpoint"
```

---

### Task 3: 数据库模型与 Alembic 迁移

**Files:**
- Create: `apps/api/app/models/db.py`, `session.py`, `analysis.py`, `alembic/env.py`, `alembic/versions/001_initial.py`
- Test: `apps/api/tests/integration/test_migrations.py`

- [ ] **Step 1: 写迁移冒烟测试**

```python
# apps/api/tests/integration/test_migrations.py
import os
from sqlalchemy import create_engine, text

def test_sessions_and_analyses_tables_exist():
    url = os.environ.get("DATABASE_URL", "postgresql+psycopg://photo:photo@localhost:5432/photo_analysis")
    engine = create_engine(url)
    with engine.connect() as conn:
        for table in ("sessions", "analyses"):
            r = conn.execute(text(
                "SELECT 1 FROM information_schema.tables WHERE table_name = :t"
            ), {"t": table})
            assert r.fetchone() is not None
```

- [ ] **Step 2: 运行确认失败** — `pytest tests/integration/test_migrations.py -v` → FAIL

- [ ] **Step 3: 实现 ORM 模型**

```python
# apps/api/app/models/session.py
import uuid
from datetime import datetime
from sqlalchemy import String, DateTime
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.models.db import Base

class Session(Base):
    __tablename__ = "sessions"
    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    client_fingerprint: Mapped[str | None] = mapped_column(String(64), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    analyses = relationship("Analysis", back_populates="session")
```

```python
# apps/api/app/models/analysis.py
import uuid
from datetime import datetime
from sqlalchemy import String, DateTime, Boolean, ForeignKey
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.models.db import Base

class Analysis(Base):
    __tablename__ = "analyses"
    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    session_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("sessions.id"))
    status: Mapped[str] = mapped_column(String(20), default="completed")
    scene: Mapped[str] = mapped_column(String(32))
    scene_source: Mapped[str] = mapped_column(String(16))
    scene_confidence: Mapped[float] = mapped_column()
    params: Mapped[dict] = mapped_column(JSONB)
    suggestions: Mapped[dict] = mapped_column(JSONB)
    interpretation: Mapped[str] = mapped_column(String(1024))
    exif_raw: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    image_key: Mapped[str] = mapped_column(String(512))
    thumb_key: Mapped[str] = mapped_column(String(512))
    partial: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    session = relationship("Session", back_populates="analyses")
```

- [ ] **Step 4: 生成并执行迁移**

Run:
```bash
cd apps/api && alembic init alembic
# 配置 env.py 引用 app.models.db.Base 与 settings.database_url
alembic revision --autogenerate -m "initial sessions analyses"
alembic upgrade head
```

- [ ] **Step 5: 测试通过** — `pytest tests/integration/test_migrations.py -v`

- [ ] **Step 6: Commit** — `feat(api): add sessions and analyses schema with alembic`

---

### Task 4: Pydantic 领域类型（ParamField / AnalysisResult）

**Files:**
- Create: `apps/api/app/schemas/param.py`, `analysis.py`
- Test: `apps/api/tests/unit/test_schemas.py`

- [ ] **Step 1: 写 schema 单元测试**

```python
# apps/api/tests/unit/test_schemas.py
from app.schemas.param import ParamField, ParamSource

def test_param_field_serializes():
    p = ParamField(value=2.8, unit="f", source=ParamSource.exif, confidence=1.0)
    d = p.model_dump()
    assert d["value"] == 2.8
    assert d["source"] == "exif"
```

- [ ] **Step 2: 实现 schemas**

```python
# apps/api/app/schemas/param.py
from enum import Enum
from pydantic import BaseModel, Field

class ParamSource(str, Enum):
    exif = "exif"
    ai = "ai"
    inferred = "inferred"

class ParamField(BaseModel):
    value: float | str | bool | None
    unit: str | None = None
    source: ParamSource
    confidence: float = Field(ge=0.0, le=1.0)

class AnalysisParams(BaseModel):
    aperture: ParamField | None = None
    shutter_speed: ParamField | None = None
    iso: ParamField | None = None
    focal_length: ParamField | None = None
    focal_length_35mm: ParamField | None = None
    exposure_bias: ParamField | None = None
    white_balance: ParamField | None = None
    flash: ParamField | None = None
    camera_make: ParamField | None = None
    camera_model: ParamField | None = None
    lens_model: ParamField | None = None
```

```python
# apps/api/app/schemas/analysis.py
from uuid import UUID
from pydantic import BaseModel
from app.schemas.param import AnalysisParams

class SuggestionBlock(BaseModel):
    device_tier: str
    label: str
    ranges: dict
    tips: list[str]

class AnalysisResponse(BaseModel):
    id: UUID
    status: str
    scene: str
    scene_source: str
    scene_confidence: float
    params: AnalysisParams
    suggestions: list[SuggestionBlock]
    interpretation: str
    partial: bool
    thumb_url: str
```

- [ ] **Step 3–5: 运行测试、通过、commit**

---

### Task 5: EXIF 解析器

**Files:**
- Create: `apps/api/app/services/exif/parser.py`
- Test: `apps/api/tests/unit/test_exif_parser.py`
- Fixture: `fixtures/images/with_exif.jpg`（从任意带 EXIF 的 JPG 复制）

- [ ] **Step 1: 写失败测试**

```python
# apps/api/tests/unit/test_exif_parser.py
from pathlib import Path
from app.services.exif.parser import parse_exif

FIXTURE = Path(__file__).resolve().parents[3] / "fixtures/images/with_exif.jpg"

def test_parse_exif_extracts_iso_aperture_shutter():
    result = parse_exif(FIXTURE.read_bytes())
    assert result.params.iso is not None
    assert result.params.iso.source.value == "exif"
    assert result.params.iso.confidence == 1.0
    assert result.exif_raw is not None
```

- [ ] **Step 2: 实现 `parser.py`**

```python
# apps/api/app/services/exif/parser.py
from dataclasses import dataclass
import piexif
from PIL import Image
import io
from fractions import Fraction
from app.schemas.param import AnalysisParams, ParamField, ParamSource

@dataclass
class ExifParseResult:
    params: AnalysisParams
    exif_raw: dict

def _rat_to_float(r) -> float:
    return float(Fraction(r[0], r[1])) if isinstance(r, tuple) else float(r)

def parse_exif(image_bytes: bytes) -> ExifParseResult:
    img = Image.open(io.BytesIO(image_bytes))
    exif_raw: dict = {}
    params = AnalysisParams()
    try:
        exif_dict = piexif.load(image_bytes)
        exif_raw = {"has_exif": True}
    except Exception:
        return ExifParseResult(params=params, exif_raw={"has_exif": False})

    exif_ifd = exif_dict.get("Exif", {})
    photo_ifd = exif_dict.get("0th", {})

    if piexif.ExifIFD.FNumber in exif_ifd:
        fnum = _rat_to_float(exif_ifd[piexif.ExifIFD.FNumber])
        params.aperture = ParamField(value=round(fnum, 1), unit="f", source=ParamSource.exif, confidence=1.0)
    if piexif.ExifIFD.ISOSpeedRatings in exif_ifd:
        iso = exif_ifd[piexif.ExifIFD.ISOSpeedRatings]
        params.iso = ParamField(value=float(iso), unit="iso", source=ParamSource.exif, confidence=1.0)
    if piexif.ExifIFD.ExposureTime in exif_ifd:
        sec = _rat_to_float(exif_ifd[piexif.ExifIFD.ExposureTime])
        params.shutter_speed = ParamField(value=sec, unit="s", source=ParamSource.exif, confidence=1.0)
    if piexif.ExifIFD.FocalLengthIn35mmFilm in exif_ifd:
        fl = float(exif_ifd[piexif.ExifIFD.FocalLengthIn35mmFilm])
        params.focal_length_35mm = ParamField(value=fl, unit="mm", source=ParamSource.exif, confidence=1.0)
    elif piexif.ExifIFD.FocalLength in exif_ifd:
        fl = _rat_to_float(exif_ifd[piexif.ExifIFD.FocalLength])
        params.focal_length = ParamField(value=fl, unit="mm", source=ParamSource.exif, confidence=1.0)

    return ExifParseResult(params=params, exif_raw=exif_raw)
```

- [ ] **Step 3–5: pytest 通过、commit**

---

### Task 6: EXIF 场景规则（YAML）

**Files:**
- Create: `config/rules/scene_exif_rules.yaml`, `apps/api/app/services/scene/exif_rules.py`
- Test: `apps/api/tests/unit/test_scene_exif_rules.py`

- [ ] **Step 1: 写规则测试**

```python
def test_portrait_scene_from_exif_mode():
    from app.services.scene.exif_rules import detect_scene_from_exif
    exif_hints = {"scene_capture_type": "Portrait"}
    scene, conf = detect_scene_from_exif(exif_hints)
    assert scene == "portrait"
    assert conf >= 0.9
```

- [ ] **Step 2: 创建 YAML（节选）**

```yaml
# config/rules/scene_exif_rules.yaml
rules:
  - name: portrait_mode
    when:
      scene_capture_type_contains: "Portrait"
    scene: portrait
    confidence: 0.95
  - name: night_flash
    when:
      flash_fired: true
      iso_gte: 1600
    scene: night
    confidence: 0.85
  - name: sports_fast_shutter
    when:
      shutter_speed_lte: 0.001
    scene: sports
    confidence: 0.8
default:
  scene: null
  confidence: 0.0
```

- [ ] **Step 3: 实现 `exif_rules.py`** — 加载 YAML，按顺序匹配 `exif_hints` dict（由 parser 从 EXIF 提取简化字段）

- [ ] **Step 4–5: 测试通过、commit**

---

### Task 7: Mock 视觉适配器

**Files:**
- Create: `apps/api/app/services/vision/base.py`, `mock.py`
- Test: `apps/api/tests/unit/test_vision_mock.py`

- [ ] **Step 1: 定义接口**

```python
# apps/api/app/services/vision/base.py
from abc import ABC, abstractmethod
from dataclasses import dataclass

@dataclass
class ScenePrediction:
    scene: str
    confidence: float

@dataclass
class ParamEstimate:
    aperture: float | None = None
    shutter_speed: float | None = None
    iso: float | None = None
    confidence: float = 0.7

class VisionAdapter(ABC):
    @abstractmethod
    async def classify_scene(self, thumb_bytes: bytes) -> ScenePrediction: ...

    @abstractmethod
    async def estimate_params(self, thumb_bytes: bytes, missing: list[str]) -> ParamEstimate: ...
```

- [ ] **Step 2: Mock 实现** — `classify_scene` 恒返回 `general, 0.75`；`estimate_params` 对 missing 返回合理默认值（f/2.8, 1/125, ISO 400）

- [ ] **Step 3–5: 测试、commit**

---

### Task 8: 建议规则引擎

**Files:**
- Create: `config/rules/suggestion_rules.yaml`, `engine.py`, `interpreter.py`
- Test: `apps/api/tests/unit/test_suggestion_engine.py`

- [ ] **Step 1: 测试五档输出**

```python
def test_engine_returns_five_device_tiers():
    from app.services.suggestions.engine import build_suggestions
    from app.schemas.param import AnalysisParams, ParamField, ParamSource
    params = AnalysisParams(
        aperture=ParamField(value=2.8, unit="f", source=ParamSource.exif, confidence=1.0),
        iso=ParamField(value=400, unit="iso", source=ParamSource.exif, confidence=1.0),
    )
    blocks = build_suggestions(scene="portrait", params=params)
    tiers = {b.device_tier for b in blocks}
    assert tiers == {"phone", "m43", "aps_c", "full_frame", "medium_format"}
```

- [ ] **Step 2: `suggestion_rules.yaml`** — 为 `portrait`, `landscape`, `night`, `general` 各定义五档 `ranges` 模板

- [ ] **Step 3: `engine.py`** — 读取 YAML，`build_suggestions(scene, params) -> list[SuggestionBlock]`

- [ ] **Step 4: `interpreter.py`** — `build_interpretation(params) -> str`（2–3 句中文模板拼接）

- [ ] **Step 5–6: 测试通过、commit**

---

### Task 9: 分析流水线 orchestrator

**Files:**
- Create: `apps/api/app/services/pipeline/preprocess.py`, `runner.py`
- Test: `apps/api/tests/integration/test_pipeline.py`

- [ ] **Step 1: 预处理** — 校验 MIME（image/jpeg, png, heic）、大小 ≤ 20MB；Pillow 生成 1024px 缩略图

- [ ] **Step 2: `runner.py` 主流程**

```python
async def run_analysis(image_bytes: bytes, vision: VisionAdapter) -> PipelineResult:
    thumb = make_thumbnail(image_bytes, max_side=1024)
    exif = parse_exif(image_bytes)
    hints = extract_scene_hints(exif.exif_raw)
    scene, src, conf = await detect_scene(hints, thumb, vision)
    params = exif.params
    missing = [k for k in ("aperture", "shutter_speed", "iso") if getattr(params, k) is None]
    partial = False
    if missing:
        est = await vision.estimate_params(thumb, missing)
        params = merge_estimates(params, est)
        partial = any(getattr(params, k) and getattr(params, k).source.value == "ai" for k in missing)
    suggestions = build_suggestions(scene, params)
    interpretation = build_interpretation(params)
    return PipelineResult(scene=scene, scene_source=src, scene_confidence=conf,
                          params=params, suggestions=suggestions,
                          interpretation=interpretation, partial=partial,
                          thumb_bytes=thumb, exif_raw=exif.exif_raw)
```

- [ ] **Step 3: 集成测试** — 用 fixture JPG 跑 `run_analysis`，断言 `status` 字段齐全

- [ ] **Step 4: commit**

---

### Task 10: 本地存储 + 会话/限流服务

**Files:**
- Create: `storage/local.py`, `session_service.py`, `rate_limit.py`, `deps.py`
- Test: `apps/api/tests/unit/test_rate_limit.py`

- [ ] **Step 1: `LocalStorage`** — `put(key, bytes) -> str`, `signed_url(key, expires=3600) -> str`（本地用 `/files/{key}` 静态路由）

- [ ] **Step 2: `SessionService`** — `get_or_create(session_id: UUID | None) -> Session`；写 Redis `session:{id}:seen` TTL 72h

- [ ] **Step 3: `RateLimitService`** — Redis key `ratelimit:{session_id}:{yyyy-mm-dd}` INCR，> 20 抛 `RateLimitExceeded`

- [ ] **Step 4: 单元测试限流** — mock Redis fakeredis

- [ ] **Step 5: commit**

---

### Task 11: Analysis API 路由

**Files:**
- Create: `apps/api/app/routers/analyses.py`, `sessions.py`
- Test: `apps/api/tests/integration/test_analyses_api.py`

- [ ] **Step 1: POST `/v1/analyses` 集成测试**

```python
async def test_create_analysis_returns_201():
    # multipart file + header X-Session-Id
    # assert response has id, params, suggestions len 5
```

- [ ] **Step 2: 实现 POST** — 限流 → 存储原图/缩略图 → `run_analysis` → 写 PG → 返回 `AnalysisResponse` + `thumb_url`

- [ ] **Step 3: GET `/v1/analyses/{id}`** — 404 若过期

- [ ] **Step 4: PATCH `/v1/analyses/{id}/scene`** — body `{"scene":"landscape"}`；仅 `build_suggestions` + 更新 PG

- [ ] **Step 5: GET `/v1/sessions/me/analyses?limit=10`**

- [ ] **Step 6: 错误码** — 413/415/429/503 按 spec 表

- [ ] **Step 7: commit**

---

### Task 12: 过期清理 Job

**Files:**
- Create: `apps/api/app/jobs/cleanup.py`, `apps/api/tests/unit/test_cleanup.py`

- [ ] **Step 1: `cleanup_expired()`** — 查询 `expires_at < now()`，删 storage keys，删 PG 行

- [ ] **Step 2: CLI 入口** — `python -m app.jobs.cleanup`

- [ ] **Step 3: Makefile target** — `make cleanup`

- [ ] **Step 4: commit**

---

### Task 13: Next.js Web 脚手架

**Files:**
- Create: `apps/web/*`（`create-next-app` with TS, Tailwind, App Router）

- [ ] **Step 1: 初始化**

Run:
```bash
cd apps && npx create-next-app@14 web --typescript --tailwind --eslint --app --src-dir=false --import-alias="@/*"
```

- [ ] **Step 2: 添加 `lib/session.ts`**

```typescript
const KEY = "photo_session_id";

export function getSessionId(): string {
  if (typeof window === "undefined") return "";
  let id = localStorage.getItem(KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(KEY, id);
  }
  return id;
}
```

- [ ] **Step 3: 添加 `lib/api.ts`** — `createAnalysis(file)`, `getAnalysis(id)`, `patchScene(id, scene)`, `listHistory()`

- [ ] **Step 4: `.env.local`** — `NEXT_PUBLIC_API_URL=http://localhost:8000`

- [ ] **Step 5: commit**

---

### Task 14: 上传首页 UI

**Files:**
- Create: `apps/web/components/UploadDropzone.tsx`, modify `apps/web/app/page.tsx`

- [ ] **Step 1: `UploadDropzone`** — 拖拽/点击；accept `.jpg,.jpeg,.png,.heic`；>20MB 前端拦截

- [ ] **Step 2: 上传流程** — loading → `router.push(/analyses/${id})`

- [ ] **Step 3: 首页布局** — 标题、说明、历史侧边（调用 `listHistory`）

- [ ] **Step 4: 手动验证** — `docker compose up` + `uvicorn` + `npm run dev`

- [ ] **Step 5: commit**

---

### Task 15: 结果页 UI

**Files:**
- Create: `ParamCard.tsx`, `SceneSelect.tsx`, `DeviceTierTabs.tsx`, `app/analyses/[id]/page.tsx`

- [ ] **Step 1: `ParamCard`** — 展示 value + `EXIF`/`AI` badge；confidence < 0.5 显示「仅供参考」

- [ ] **Step 2: `SceneSelect`** — 8 场景下拉；onChange → PATCH → 刷新 suggestions

- [ ] **Step 3: `DeviceTierTabs`** — 五档 Tab + ranges + tips 列表

- [ ] **Step 4: 解读文案区** — `interpretation` 段落

- [ ] **Step 5: commit**

---

### Task 16: Playwright E2E

**Files:**
- Create: `apps/web/e2e/upload.spec.ts`, `playwright.config.ts`

- [ ] **Step 1: 安装 Playwright** — `npm init playwright@latest`

- [ ] **Step 2: E2E 测试**

```typescript
import { test, expect } from "@playwright/test";
import path from "path";

test("upload sample and see params", async ({ page }) => {
  await page.goto("http://localhost:3000");
  const file = path.join(__dirname, "../../../fixtures/images/with_exif.jpg");
  await page.locator('input[type="file"]').setInputFiles(file);
  await expect(page).toHaveURL(/\/analyses\//, { timeout: 15000 });
  await expect(page.getByText(/ISO|iso/i)).toBeVisible();
  await expect(page.getByRole("tab", { name: /全画幅|全幅/i })).toBeVisible();
});
```

- [ ] **Step 3: 文档化运行** — README 节选：`make e2e` 需 API+Web+fixtures 就绪

- [ ] **Step 4: commit**

---

### Task 17: Makefile 与 README

**Files:**
- Create: `README.md`, expand `Makefile`

```makefile
.PHONY: up down api web test e2e cleanup

up:
\tdocker compose up -d

api:
\tcd apps/api && source .venv/bin/activate && uvicorn app.main:app --reload --port 8000

web:
\tcd apps/web && npm run dev

test:
\tcd apps/api && pytest -q

e2e:
\tcd apps/web && npx playwright test

cleanup:
\tcd apps/api && python -m app.jobs.cleanup
```

- [ ] **Step 1–2: 编写 README**（中文）：前置条件、启动顺序、环境变量说明

- [ ] **Step 3: commit** — `docs: add README and dev Makefile targets`

---

### Task 18: CI（GitHub Actions 可选）

**Files:**
- Create: `.github/workflows/ci.yml`

- [ ] **Step 1: workflow** — services: postgres, redis；`pytest`；`npm run build` web

- [ ] **Step 2: commit**

---

## Plan Self-Review

| Spec 要求 | 对应 Task |
|-----------|-----------|
| EXIF 优先 + AI 补全 | Task 5, 7, 9 |
| 场景 EXIF → AI → 用户改选 | Task 6, 9, 11 (PATCH) |
| 五档建议 + 解读 | Task 8, 15 |
| 匿名会话 10 条 / 72h | Task 3, 10, 11, 12 |
| 限流 20/日 | Task 10, 11 |
| 413/415/429/503 | Task 9, 11 |
| Web 响应式 | Task 13–15 |
| E2E | Task 16 |
| 视觉 API 可插拔 | Task 7 (+ http_adapter 后续) |
| MinIO/OSS | Task 1, 10 (s3.py 生产切换) |

- [x] 无 TBD/「适当处理」类占位
- [x] 类型名 `ParamField`, `AnalysisResponse`, `SuggestionBlock` 全文一致
- [x] MVP 范围未纳入微信登录/技能树

**未包含在本计划（v1.5+）：** `http_adapter.py` 真实厂商对接、`users/devices` 表、微信小程序、技能树。

---

## Spec Coverage Gaps

无 — MVP spec 条目均有对应 Task。

---

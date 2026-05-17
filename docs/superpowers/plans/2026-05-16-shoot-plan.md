# Shoot Plan（参考片 → 今日怎么拍）Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在 MVP 分析闭环上交付 v1.6 Phase 1：先完成参考片分析增强（`reference_profile`），再基于今日天气/光照与本机器材生成可解释的机内参数建议与后期 A+B+C 指引；并支持无参考片的出门拍摄流程。

**Architecture:** 沿用 FastAPI 同步 API + YAML 规则引擎。分析流水线末尾构建 `reference_profile`；`shoot_plan` 由独立 `ShootPlanEngine` 根据 `reference_profile` 或 `style_intent` + `shooting_context` + `gear_profile` 计算。天气通过可插拔 `WeatherAdapter`（Phase 1 默认 Mock，可换 Open-Meteo HTTP）。Web 用步骤条强制「先分析、后方案」；器材仅存 `localStorage`。

**Tech Stack:** Python 3.12, FastAPI, SQLAlchemy 2, Alembic, Pydantic v2, pytest; Next.js 14, TypeScript, Tailwind, Playwright; YAML 规则于 `config/rules/`。

**Spec:** `docs/superpowers/specs/2026-05-16-shoot-plan-design.md`

**Scope:** 本计划仅 **Phase 1**。Phase 2（视觉/LLM 润色、云端设备库）不在此计划内。

---

## File Structure（增量）

```
photo-analysis/
├── config/rules/
│   ├── lighting_inference.yaml      # EXIF/场景 → lighting 标签
│   ├── ev_compensation.yaml         # 天气/时段 → ev_delta
│   ├── shoot_plan_scenes.yaml       # 无参考片 scene×style → 目标 EV
│   └── post_edit_templates.yaml     # 后期 A+B+C 模板
├── apps/api/
│   ├── alembic/versions/002_shoot_plan_columns.py
│   ├── app/
│   │   ├── schemas/
│   │   │   ├── reference.py         # ReferenceProfile, LightingProfile
│   │   │   ├── shoot_context.py     # ShootingContext, GearProfile, StyleIntent
│   │   │   └── shoot_plan.py        # ShootPlan, CameraSetting, PostEdit
│   │   ├── routers/
│   │   │   ├── shoot_plans.py       # POST/GET analyses/{id}/shoot-plan, POST outing
│   │   │   └── analyses.py          # MODIFY: 返回 reference_profile; PATCH 重算 shoot_plan
│   │   ├── services/
│   │   │   ├── reference/
│   │   │   │   └── builder.py       # 构建 reference_profile
│   │   │   ├── weather/
│   │   │   │   ├── base.py
│   │   │   │   ├── mock.py
│   │   │   │   └── open_meteo.py    # 可选真实 API
│   │   │   └── shoot_plan/
│   │   │       ├── engine.py        # 主引擎
│   │   │       ├── ev.py            # EV 计算与补偿
│   │   │       ├── gear_mapper.py   # 器材 clamp
│   │   │       └── post_templates.py
│   │   └── models/analysis.py       # MODIFY: +3 JSON 列
│   └── tests/
│       ├── unit/test_reference_builder.py
│       ├── unit/test_shoot_plan_engine.py
│       └── integration/test_shoot_plan_api.py
└── apps/web/
    ├── lib/
    │   ├── gear.ts                  # localStorage CRUD
    │   ├── types.ts                 # MODIFY: ShootPlan 等类型
    │   └── api.ts                   # MODIFY: shoot-plan API
    ├── app/
    │   ├── gear/page.tsx
    │   ├── shoot/outing/page.tsx
    │   └── analyses/[id]/page.tsx   # MODIFY: 步骤条 + 两步 UI
    ├── components/
    │   ├── AnalysisStepper.tsx
    │   ├── ReferenceProfileSummary.tsx
    │   ├── ShootContextForm.tsx
    │   ├── ShootPlanCard.tsx
    │   └── PostEditTabs.tsx
    └── e2e/
        ├── shoot-plan.spec.ts
        └── outing.spec.ts
```

---

### Task 1: Pydantic 模式与 DB 迁移

**Files:**
- Create: `apps/api/app/schemas/reference.py`, `shoot_context.py`, `shoot_plan.py`
- Modify: `apps/api/app/models/analysis.py`, `apps/api/app/schemas/analysis.py`
- Create: `apps/api/alembic/versions/002_shoot_plan_columns.py`
- Test: `apps/api/tests/unit/test_schemas_shoot_plan.py`（可选，或合入 integration）

- [ ] **Step 1: 新建 `reference.py`**

```python
# apps/api/app/schemas/reference.py
from pydantic import BaseModel, Field
from app.schemas.param import AnalysisParams


class LightingProfile(BaseModel):
    type: str = Field(description="front|side|back|diffused|night|unknown")
    brightness: str = Field(description="under|normal|over")
    contrast: str = Field(description="low|normal|high")
    color_temp: str = Field(description="cool|neutral|warm")


class ReferenceProfile(BaseModel):
    params: AnalysisParams
    scene: str
    scene_source: str
    scene_confidence: float
    lighting: LightingProfile
    target_look_summary: str
    interpretation: str
```

- [ ] **Step 2: 新建 `shoot_context.py` 与 `shoot_plan.py`**

```python
# apps/api/app/schemas/shoot_context.py
from pydantic import BaseModel, Field


class LocationInput(BaseModel):
    lat: float = Field(ge=-90, le=90)
    lon: float = Field(ge=-180, le=180)
    label: str = ""


class WeatherSummary(BaseModel):
    summary: str = ""
    cloud_cover: float | None = None
    source: str = "api"  # api | manual_fallback


class ShootingContext(BaseModel):
    date: str  # YYYY-MM-DD
    time_of_day: str  # morning|midday|afternoon|golden_hour|blue_hour|night
    location: LocationInput
    lighting_override: list[str] = []
    weather: WeatherSummary | None = None
    ev_delta_vs_clear: float = 0.0


class GearBody(BaseModel):
    brand: str = ""
    model: str = ""
    sensor_format: str = Field(pattern="^(phone|m43|aps_c|full_frame|medium_format)$")
    iso_performance: str = Field(default="normal", pattern="^(good|normal|poor)$")


class GearLens(BaseModel):
    name: str = ""
    focal_length_mm: float = Field(gt=0, le=2000)
    max_aperture: float = Field(gt=0, le=32)
    zoom: bool = False


class GearProfile(BaseModel):
    id: str = ""
    body: GearBody
    lens: GearLens


class StyleIntent(BaseModel):
    scene: str
    style_tags: list[str] = []
    description: str = ""
```

```python
# apps/api/app/schemas/shoot_plan.py
from pydantic import BaseModel


class VsReference(BaseModel):
    reference: float | None = None
    delta_note: str = ""


class CameraSetting(BaseModel):
    key: str
    value: float | str
    unit: str | None = None
    reason: str
    vs_reference: VsReference | None = None
    clamped: bool = False


class LrMobileItem(BaseModel):
    panel: str
    item: str
    delta: str
    note: str = "近似值"


class PostPreset(BaseModel):
    id: str
    label: str
    raw_path: list[str]
    jpg_path: list[str]


class PostEdit(BaseModel):
    direction: list[str]
    lightroom_mobile: list[LrMobileItem]
    presets: list[PostPreset]


class ShootPlan(BaseModel):
    camera_settings: list[CameraSetting]
    warnings: list[str]
    post_edit: PostEdit
```

- [ ] **Step 3: `Analysis` ORM 增加三列**

```python
# apps/api/app/models/analysis.py — 在 partial 后增加
reference_profile: Mapped[dict | None] = mapped_column(JSON, nullable=True)
shoot_plan: Mapped[dict | None] = mapped_column(JSON, nullable=True)
shoot_context: Mapped[dict | None] = mapped_column(JSON, nullable=True)
```

- [ ] **Step 4: Alembic `002_shoot_plan_columns.py`**

```python
def upgrade():
    op.add_column("analyses", sa.Column("reference_profile", sa.JSON(), nullable=True))
    op.add_column("analyses", sa.Column("shoot_plan", sa.JSON(), nullable=True))
    op.add_column("analyses", sa.Column("shoot_context", sa.JSON(), nullable=True))

def downgrade():
    op.drop_column("analyses", "shoot_context")
    op.drop_column("analyses", "shoot_plan")
    op.drop_column("analyses", "reference_profile")
```

Run: `cd apps/api && . .venv/bin/activate && alembic upgrade head`  
Expected: 迁移成功；SQLite `dev.db` 出现新列。

- [ ] **Step 5: `AnalysisResponse` 增加可选 `reference_profile`**

```python
# apps/api/app/schemas/analysis.py
from app.schemas.reference import ReferenceProfile

class AnalysisResponse(BaseModel):
    # ...existing fields...
    reference_profile: ReferenceProfile | None = None
```

- [ ] **Step 6: Commit**

```bash
git add apps/api/app/schemas apps/api/app/models/analysis.py apps/api/alembic/versions/002_shoot_plan_columns.py
git commit -m "feat(api): add shoot plan schemas and DB columns"
```

---

### Task 2: `reference_profile` 构建器

**Files:**
- Create: `config/rules/lighting_inference.yaml`
- Create: `apps/api/app/services/reference/builder.py`
- Test: `apps/api/tests/unit/test_reference_builder.py`

- [ ] **Step 1: 写失败测试**

```python
# apps/api/tests/unit/test_reference_builder.py
from app.services.reference.builder import build_reference_profile


def test_portrait_exif_summary():
    params = {
        "aperture": {"value": 2.8, "unit": "f", "source": "exif", "confidence": 1.0},
        "iso": {"value": 400, "unit": "iso", "source": "exif", "confidence": 1.0},
        "shutter_speed": {"value": 0.005, "unit": "s", "source": "exif", "confidence": 1.0},
        "focal_length_35mm": {"value": 85, "unit": "mm", "source": "exif", "confidence": 1.0},
    }
    profile = build_reference_profile(
        params=params,
        scene="portrait",
        scene_source="exif",
        scene_confidence=0.95,
        interpretation="光圈较大，景深较浅。",
    )
    assert profile.scene == "portrait"
    assert profile.lighting.type in ("side", "front", "unknown")
    assert "人像" in profile.target_look_summary or "景深" in profile.target_look_summary
```

Run: `cd apps/api && pytest tests/unit/test_reference_builder.py -v`  
Expected: FAIL `ModuleNotFoundError`

- [ ] **Step 2: 实现 `builder.py`**

规则要点（Phase 1）：
- `aperture <= 2.8` + 人像场景 → `lighting.type=side` 或 `front`，`contrast=high`
- `iso >= 1600` 或 `shutter < 1/30` → `brightness=under` 或 night
- `exposure_bias < 0` → `brightness=under`
- `target_look_summary`：拼接模板句，如 `"{scene_label}，{aperture_desc}，{brightness_desc}，{color_temp}调"`

```python
# apps/api/app/services/reference/builder.py
from pathlib import Path
import yaml
from app.schemas.reference import ReferenceProfile, LightingProfile
from app.schemas.param import AnalysisParams
from app.lib.constants import SCENE_LABELS  # 或内联 dict

_RULES_PATH = Path(__file__).resolve().parents[5] / "config" / "rules" / "lighting_inference.yaml"


def build_reference_profile(
    *,
    params: dict,
    scene: str,
    scene_source: str,
    scene_confidence: float,
    interpretation: str,
) -> ReferenceProfile:
    lighting = _infer_lighting(params, scene)
    summary = _build_summary(scene, params, lighting)
    return ReferenceProfile(
        params=AnalysisParams.model_validate(params),
        scene=scene,
        scene_source=scene_source,
        scene_confidence=scene_confidence,
        lighting=lighting,
        target_look_summary=summary,
        interpretation=interpretation,
    )
```

（实现 `_infer_lighting` / `_build_summary` 读 YAML 或硬编码表；保持纯函数便于单测。）

- [ ] **Step 3: 测试通过**

Run: `pytest tests/unit/test_reference_builder.py -v`  
Expected: PASS

- [ ] **Step 4: 在 `runner.py` 分析结束后调用并持久化**

Modify `apps/api/app/routers/analyses.py` `create_analysis`：在 `run_analysis` 返回后 `build_reference_profile(...)`，写入 `row.reference_profile`。

- [ ] **Step 5: Commit**

```bash
git commit -m "feat(api): build reference_profile after analysis"
```

---

### Task 3: 天气适配器

**Files:**
- Create: `apps/api/app/services/weather/base.py`, `mock.py`, `open_meteo.py`
- Modify: `apps/api/app/config.py` — `weather_adapter: str = "mock"`
- Test: `apps/api/tests/unit/test_weather_adapter.py`

- [ ] **Step 1: 接口 + Mock**

```python
# apps/api/app/services/weather/base.py
from abc import ABC, abstractmethod
from datetime import datetime
from app.schemas.shoot_context import WeatherSummary


class WeatherAdapter(ABC):
    @abstractmethod
    async def get_conditions(
        self, lat: float, lon: float, when: datetime
    ) -> WeatherSummary: ...
```

```python
# apps/api/app/services/weather/mock.py
class MockWeatherAdapter(WeatherAdapter):
    async def get_conditions(self, lat, lon, when) -> WeatherSummary:
        return WeatherSummary(summary="多云", cloud_cover=0.6, source="api")
```

- [ ] **Step 2: Open-Meteo（无 key）**

`GET https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&hourly=cloudcover&timezone=auto`  
解析当前小时 `cloudcover` → `summary` 文案 + `cloud_cover` 0–1。

- [ ] **Step 3: `factory.py`**

```python
def get_weather_adapter() -> WeatherAdapter:
    if settings.weather_adapter == "open_meteo":
        return OpenMeteoAdapter()
    return MockWeatherAdapter()
```

- [ ] **Step 4: 单测 Mock 返回结构**

- [ ] **Step 5: Commit**

```bash
git commit -m "feat(api): weather adapter mock and open-meteo"
```

---

### Task 4: 拍摄方案规则引擎

**Files:**
- Create: `config/rules/ev_compensation.yaml`, `shoot_plan_scenes.yaml`, `post_edit_templates.yaml`
- Create: `apps/api/app/services/shoot_plan/ev.py`, `gear_mapper.py`, `post_templates.py`, `engine.py`
- Test: `apps/api/tests/unit/test_shoot_plan_engine.py`

- [ ] **Step 1: 失败测试 — 参考片人像 + 多云补偿**

```python
def test_shoot_plan_adjusts_for_overcast(reference_portrait_profile, gear_full_frame_50_18, shooting_context_overcast):
    from app.services.shoot_plan.engine import build_shoot_plan
    plan = build_shoot_plan(
        reference_profile=reference_portrait_profile,
        style_intent=None,
        shooting_context=shooting_context_overcast,
        gear=gear_full_frame_50_18,
    )
    keys = {s.key for s in plan.camera_settings}
    assert "aperture" in keys and "iso" in keys
    assert any("多云" in s.reason or "EV" in s.reason for s in plan.camera_settings)
    assert len(plan.post_edit.direction) >= 1
```

- [ ] **Step 2: `ev.py` — 从 params 算目标 EV，加 `ev_delta_vs_clear`**

```python
def estimate_ev(aperture: float, shutter_s: float, iso: float) -> float:
    import math
    return math.log2((aperture ** 2) / shutter_s) - math.log2(iso / 100)
```

- [ ] **Step 3: `gear_mapper.py` — 三元组求解**

输入：目标 EV、镜头 `max_aperture`、场景快门下限（人像 `1/125s`）。  
输出：`(aperture, shutter, iso)`，超限则 `clamped=True` 并生成 `warnings`。

- [ ] **Step 4: `post_templates.py` — 读 YAML 按 scene+lighting 选模板**

- [ ] **Step 5: `engine.py` 组装 `ShootPlan`**

```python
def build_shoot_plan(
    *,
    reference_profile: ReferenceProfile | None,
    style_intent: StyleIntent | None,
    shooting_context: ShootingContext,
    gear: GearProfile,
) -> ShootPlan:
    ...
```

无 `reference_profile` 时从 `style_intent.scene` + `style_tags` 查 `shoot_plan_scenes.yaml` 得目标 EV。

- [ ] **Step 6: 测试通过 + Commit**

```bash
git commit -m "feat(api): shoot plan rule engine"
```

---

### Task 5: Shoot Plan API 路由

**Files:**
- Create: `apps/api/app/routers/shoot_plans.py`
- Modify: `apps/api/app/main.py`, `apps/api/app/routers/analyses.py`
- Test: `apps/api/tests/integration/test_shoot_plan_api.py`

- [ ] **Step 1: 集成测试骨架**

```python
def test_create_shoot_plan_after_analysis(client, sample_jpg):
    created = client.post("/v1/analyses", files={"file": sample_jpg}, headers=session_header)
    aid = created.json()["id"]
    body = {
        "shooting_context": {
            "date": "2026-05-16",
            "time_of_day": "afternoon",
            "location": {"lat": 31.23, "lon": 121.47, "label": "上海"},
            "lighting_override": ["overcast"],
        },
        "gear_profile": { ... minimal valid gear ... },
    }
    resp = client.post(f"/v1/analyses/{aid}/shoot-plan", json=body, headers=session_header)
    assert resp.status_code == 200
    data = resp.json()
    assert data["camera_settings"]
    assert data["post_edit"]["direction"]
```

- [ ] **Step 2: `POST/GET /v1/analyses/{id}/shoot-plan`**

- 校验 analysis `status == completed`，否则 409
- 合并天气：若 body 无 `weather` 且 adapter 可用则 `await get_conditions`
- 若天气失败且 `lighting_override` 为空 → 400 提示选手动标签
- 持久化 `shoot_plan`、`shoot_context` 到行
- 计入 `rate_limit`（复用 `check_rate_limit`）

- [ ] **Step 3: `POST /v1/shoot-plans/outing`**

Body: `StyleIntent` + `ShootingContext` + `GearProfile` → 直接 `build_shoot_plan(reference_profile=None, ...)`，**不写** `analyses` 表（或写 ephemeral 可选，Phase 1 仅返回 JSON）。

- [ ] **Step 4: 注册 router**

```python
# apps/api/app/main.py
from app.routers.shoot_plans import router as shoot_plans_router
app.include_router(shoot_plans_router)
```

- [ ] **Step 5: PATCH scene 时若已有 `shoot_context`+`gear` 快照则重算 `shoot_plan`**

Modify `patch_scene` in `analyses.py`：读取已存 `shoot_context` 与请求中可选 `gear_profile`（或跳过若无快照）。

- [ ] **Step 6: pytest 通过 + Commit**

```bash
git commit -m "feat(api): shoot-plan and outing endpoints"
```

---

### Task 6: Web — 类型、API、器材本机存储

**Files:**
- Create: `apps/web/lib/gear.ts`
- Modify: `apps/web/lib/types.ts`, `apps/web/lib/api.ts`

- [ ] **Step 1: `types.ts` 增加 ShootPlan 等接口（与 Pydantic 对齐）**

- [ ] **Step 2: `gear.ts`**

```typescript
const PROFILES_KEY = "photo_gear_profiles";
const ACTIVE_KEY = "photo_active_gear";

export function listGearProfiles(): GearProfile[] { ... }
export function saveGearProfile(p: GearProfile): void { ... }
export function deleteGearProfile(id: string): void { ... }
export function getActiveGear(): GearProfile | null { ... }
export function setActiveGear(id: string): void { ... }
```

- [ ] **Step 3: `api.ts`**

```typescript
export async function createShootPlan(
  analysisId: string,
  body: { shooting_context: ShootingContext; gear_profile: GearProfile }
): Promise<ShootPlan> { ... }

export async function getShootPlan(analysisId: string): Promise<ShootPlan | null> { ... }

export async function createOutingPlan(body: {
  style_intent: StyleIntent;
  shooting_context: ShootingContext;
  gear_profile: GearProfile;
}): Promise<ShootPlan> { ... }
```

- [ ] **Step 4: Commit**

```bash
git commit -m "feat(web): gear storage and shoot-plan API client"
```

---

### Task 7: Web — 器材页与步骤条结果页

**Files:**
- Create: `apps/web/app/gear/page.tsx`
- Create: `apps/web/components/AnalysisStepper.tsx`, `ReferenceProfileSummary.tsx`, `ShootContextForm.tsx`, `ShootPlanCard.tsx`, `PostEditTabs.tsx`
- Modify: `apps/web/app/analyses/[id]/page.tsx`, `apps/web/app/page.tsx`, `apps/web/components/SiteHeader.tsx`

- [ ] **Step 1: `AnalysisStepper` — 两步，step 2 禁用直至 `reference_profile` 存在**

- [ ] **Step 2: 步骤 1 — 复用 MVP 组件 + `ReferenceProfileSummary`（光线标签 + `target_look_summary`）**

- [ ] **Step 3: 步骤 2 — `ShootContextForm`**

字段：日期、时段、经纬度/城市名、光照 override chips、器材下拉（读 `gear.ts`；无器材时链到 `/gear`）。

- [ ] **Step 4: 提交调用 `createShootPlan` → `ShootPlanCard` + `PostEditTabs`（A/B/C 三个 Tab）**

- [ ] **Step 5: `/gear` 页 — 列表 + 表单新增/编辑机身镜头**

- [ ] **Step 6: 首页增加链接「出门拍摄建议」→ `/shoot/outing`**

- [ ] **Step 7: Commit**

```bash
git commit -m "feat(web): stepper analysis page and gear management"
```

---

### Task 8: Web — 出门拍摄页

**Files:**
- Create: `apps/web/app/shoot/outing/page.tsx`

- [ ] **Step 1: 表单 — 场景 + 风格 tags + 描述 + `ShootContextForm` + 器材**

- [ ] **Step 2: 提交 `createOutingPlan` → 同 `ShootPlanCard` / `PostEditTabs`**

- [ ] **Step 3: Commit**

```bash
git commit -m "feat(web): outing shoot plan page"
```

---

### Task 9: E2E 与文档

**Files:**
- Create: `apps/web/e2e/shoot-plan.spec.ts`, `outing.spec.ts`
- Modify: `README.md`

- [ ] **Step 1: `shoot-plan.spec.ts`**

1. 上传 `fixtures/images/with_exif.jpg`
2. 断言步骤 1 出现效果摘要
3. 切换到步骤 2，填默认环境与选器材（测试前在 `beforeEach` 注入 localStorage 样例 gear）
4. 点击「生成今日方案」
5. 断言出现 `reason` 文案与后期 Tab「方向」

- [ ] **Step 2: `outing.spec.ts`**

1. 打开 `/shoot/outing`
2. 选场景风光 + 标签，提交
3. 断言机内建议可见

- [ ] **Step 3: README 增加 v1.6 说明与 API 表**

- [ ] **Step 4: 全量验证**

```bash
cd apps/api && pytest -q
cd apps/web && npm run build && npx playwright test
./start.sh  # 冒烟
```

- [ ] **Step 5: Commit**

```bash
git commit -m "test(e2e): shoot plan flows; docs: v1.6"
```

---

## Spec Coverage（自检）

| 规格章节 | 任务 |
|----------|------|
| 先分析参考片再今日方案 | Task 2 + Task 7 步骤条 |
| reference_profile | Task 2 |
| 天气混合 C | Task 3 + Task 5 |
| 本机器材 B | Task 6 + Task 7 `/gear` |
| 后期 A+B+C | Task 4 `post_templates` + Task 7 `PostEditTabs` |
| 出门流程 | Task 5 outing API + Task 8 |
| POST/GET shoot-plan | Task 5 |
| PATCH 重算 | Task 5 Step 5 |
| 限流 | Task 5 复用 rate_limit |
| Phase 2 不做 | 未列入任务 |

---

## 执行方式

计划已保存至 `docs/superpowers/plans/2026-05-16-shoot-plan.md`。

**两种执行方式：**

1. **Subagent-Driven（推荐）** — 每任务派发独立子代理，任务间你做 review，迭代快。  
2. **Inline Execution** — 在本会话用 executing-plans 按批次执行，检查点暂停给你看。

你更想用哪一种？回复 **1** 或 **2** 即可开始 Phase 1 实现。

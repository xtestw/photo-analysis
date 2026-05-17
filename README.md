# Photo Analysis

摄影爱好者 Web 工具：上传照片反推拍摄参数（EXIF 优先 + AI 兜底），并按场景给出五档设备参数建议。

**v1.6 新增：** 先分析参考片 → 结合今日天气/光照与本机器材 → 生成今日机内参数与后期建议（方向 / Lightroom / 风格预设）；支持无参考片的「出门拍摄建议」。

## 文档

- MVP 设计：`docs/superpowers/specs/2026-05-15-photo-analysis-design.md`
- 拍摄方案设计：`docs/superpowers/specs/2026-05-16-shoot-plan-design.md`
- 拍摄方案实施计划：`docs/superpowers/plans/2026-05-16-shoot-plan.md`

## 本地开发（无需 Docker 的快速路径）

### 1. API

```bash
cd apps/api
python3 -m venv .venv && source .venv/bin/activate
pip install -e ".[dev]"
cp .env.example .env   # 或使用已配置的 sqlite .env
uvicorn app.main:app --reload --port 8100
```

默认使用 SQLite（`dev.db`）与 fakeredis（Redis 不可用时自动降级）。

### 2. Web

```bash
cd apps/web
cp .env.local.example .env.local
npm install
npm run dev
```

浏览器打开 http://localhost:3100

### 3. 测试

```bash
# API 单元/集成测试
cd apps/api && pytest -q

# 生成带 EXIF 的样张
python3 ../../scripts/generate_fixture.py
```

## 完整栈（PostgreSQL + Redis + MinIO）

```bash
docker compose up -d
cp .env.example .env
# 将 DATABASE_URL 改为 postgresql+psycopg://...
cd apps/api && alembic upgrade head
make api
make web
```

## 项目结构

- `apps/api` — FastAPI 分析服务
- `apps/web` — Next.js 前端
- `config/rules` — 场景 EXIF 规则与建议 YAML

## 功能概览（MVP）

- EXIF 优先反推参数，缺失时 Mock/视觉 API 补全
- 8 类场景识别（EXIF 规则 + AI）+ 用户可改场景
- 五档设备（手机 / M43 / APS-C / 全画幅 / 中画幅）参数区间建议
- 匿名会话历史（10 条 / 72 小时）
- 会话 + IP 双维度每日限流（默认各 20 次）

## v1.6 拍摄方案（参考片 → 今日怎么拍）

1. **有参考片**：首页上传 → 分析页步骤 ① 查看效果摘要与参数 → 步骤 ② 一键生成今日机内参数与后期建议（方向 / LR / 预设）。
2. **无参考片**：首页「没有参考片」→ `/shoot/outing`，选场景与风格后生成。
3. **器材**：`/gear` 管理本机档案（localStorage）；生成方案时自动带入。
4. **环境**：城市/时段/光照可折叠修改；未选手动光照时由天气规则自动补全。
5. **历史**：已生成方案的记录带「已出方案」标签，点击直达步骤 ②。

环境变量（可选真实天气）：

```bash
# apps/api/.env
WEATHER_ADAPTER=open_meteo   # 默认 mock；可换 open_meteo
```

### Phase 2：LLM 润色（可选）

在已配置 `VISION_API_KEY` 的前提下开启：

```bash
VISION_ADAPTER=http
VISION_API_KEY=sk-...
LLM_POLISH_ENABLED=true
```

启用后将：
- 上传分析时用视觉模型润色「效果摘要」
- 生成拍摄方案时润色后期「方向」文案
- 出门流程中根据自由描述自动匹配风格标签

器材页支持 **导出/导入 JSON 备份**（合并或覆盖），便于换机前保存本机档案。

### 会话云端器材（Phase 2 过渡）

同一 `X-Session-Id` 下，器材列表会自动 **PUT/GET `/v1/sessions/me/gear`** 同步（随会话 72h 过期）。
清浏览器缓存后，若会话 ID 仍在 localStorage，打开器材页可自动从云端恢复。跨设备长期同步需后续账号体系。

## 常见问题

| 现象 | 处理 |
|------|------|
| 首页显示「API 未连接」 | 确认 `apps/api` 已在 **8100** 端口启动（见 `config/ports.env`） |
| 无拍摄参数 | 照片 EXIF 可能被平台剥离，仍会显示场景建议 |
| HEIC 无法解析 | `pip install pillow-heif` 后重启 API |

## 视觉 API（可选）

默认 `VISION_ADAPTER=mock`。接入 OpenAI 或兼容接口时：

```bash
# apps/api/.env
VISION_ADAPTER=http
VISION_API_URL=https://api.openai.com/v1
VISION_API_KEY=sk-your-key
VISION_MODEL=gpt-4o-mini
```

## E2E 测试

```bash
cd apps/web
npm install -D @playwright/test
npx playwright install chromium
npm run test:e2e
# 或根目录: make e2e
```

## 专用端口

| 服务 | 端口 | 说明 |
|------|------|------|
| Web | **3100** | Next.js |
| API | **8100** | FastAPI |
| Postgres | **5433** | Docker 模式 |
| Redis | **6380** | Docker 模式 |
| MinIO | **9002** / **9003** | API / 控制台 |

统一配置：`config/ports.env`（修改后重新 `./start.sh`）

## 一键启动

```bash
chmod +x start.sh   # 首次需要
./start.sh          # API + Web（SQLite，默认 Mock 视觉）

./start.sh --docker # 使用 Docker 中的 Postgres/Redis
./start.sh --install # 重装依赖
./start.sh --help   # 查看端口说明
```

等价命令：`make dev` · 查看端口：`make ports`

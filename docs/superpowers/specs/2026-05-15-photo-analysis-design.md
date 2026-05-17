# 摄影参数分析网站 — 产品设计规格

**日期：** 2026-05-15  
**状态：** 已批准（2026-05-15）  
**范围：** MVP（v1）+ v2+ 衔接说明

---

## 1. 产品愿景

面向摄影爱好者的 Web 产品：上传照片后反推拍摄参数，并结合场景给出多档设备的参数区间建议。前期聚焦「参数反推 + 场景化建议」；后续扩展微信登录、设备档案、个人图库、作品展示与拍摄技能树。

### 1.1 已确认的产品决策

| 维度 | 决策 |
|------|------|
| 参数来源 | EXIF 优先；关键参数缺失时调用视觉 API；每项标注 `source` 与 `confidence` |
| MVP 范围 | 分析闭环优先；微信登录、设备录入、个性化机型建议后置 |
| 客户端 | 先做响应式 Web；REST API 预留微信小程序 |
| 结果页 | 参数 + 通俗解读 + 场景化建议（五档设备参考） |
| 数据留存 | 匿名会话；最近 10 条分析；72 小时 TTL 自动清理 |
| 场景判定 | EXIF 规则优先；不足时视觉 API；用户可改场景并重算建议 |
| 设备分档 | 手机 / M43 / APS-C / 全画幅 / 中画幅 |
| 基础设施 | 本地 EXIF + 规则引擎；仅在场景识别与参数补全时调用外部视觉 API |

---

## 2. MVP 边界

### 2.1 包含

1. **上传与分析**：支持 JPG、PNG、HEIC；单文件最大 20MB
2. **结果页**：反推参数、来源徽章、场景（可改）、五档建议、2–3 句参数解读
3. **匿名会话历史**：`X-Session-Id` 下最近 10 条，72h 过期
4. **防滥用**：每会话 / IP 每日最多 20 次分析（可配置）
5. **场景改选**：`PATCH` 仅重算规则建议，不重复调用视觉 API

### 2.2 不包含（v1 明确不做）

- 微信登录与账号体系（实现留 v1.5）
- 用户设备库与针对具体机型的建议
- 永久个人图库、作品广场、社交
- 拍摄技能树
- RAW 格式解析（可显示「即将支持」）
- 图片内容审核（无私开展示墙）

### 2.3 数值常量（MVP 默认）

| 常量 | 值 |
|------|-----|
| 会话历史条数上限 | 10 |
| 会话与记录 TTL | 72 小时 |
| 单文件大小上限 | 20 MB |
| 每日分析上限（每会话或 IP） | 20 |
| 流水线总超时 | 12 秒 |
| 单次外部 API 超时 | 5 秒 |
| 分析 P95 目标 | < 8 秒（同步） |
| 缩略图长边 | 1024 px |
| OSS 签名 URL 有效期 | 1 小时 |

---

## 3. 架构方案

### 3.1 选定方案

**前后端分离 + 同步分析 API（方案 2）。**

- **Web：** Next.js 14+（App Router），响应式 UI
- **API：** Python FastAPI，REST `/v1/*`
- **数据：** PostgreSQL（元数据）+ Redis（会话 TTL、限流）+ 国内对象存储（OSS/COS）
- **部署：** 单区域 Docker Compose 起步（如华东）

不采用全栈单体（不利于小程序复用）；MVP 不引入任务队列，但 API 响应结构预留异步扩展（见 5.2）。

### 3.2 组件职责

| 组件 | 职责 |
|------|------|
| Web | 上传、结果展示、场景改选、会话历史 |
| REST API | 限流、编排、CRUD 分析记录 |
| 分析流水线 | EXIF → 场景 → 参数补全 → 建议 |
| 规则引擎 | 配置驱动：`scene × device_tier` → 区间与文案 |
| 视觉适配器 | 可插拔供应商；场景分类 + 参数估计 |
| PostgreSQL | `sessions`、`analyses` |
| Redis | 会话活跃、限流计数 |
| 对象存储 | 原图、缩略图；生命周期与 DB 同步删除 |

### 3.3 架构图

```mermaid
flowchart TB
  subgraph clients [客户端]
    Web[响应式 Web]
    MP[微信小程序 v2]
  end

  subgraph api [API 服务]
    Gateway[REST API]
    Session[会话管理]
    Pipeline[分析流水线]
    Rules[规则与建议引擎]
    VisionAdapter[视觉 API 适配器]
  end

  subgraph data [数据层]
    OSS[(对象存储)]
    PG[(PostgreSQL)]
    Redis[(Redis TTL)]
  end

  subgraph external [外部]
    VisionAPI[国内多模态/视觉 API]
  end

  Web --> Gateway
  MP -.-> Gateway
  Gateway --> Session
  Gateway --> Pipeline
  Pipeline --> Rules
  Pipeline --> VisionAdapter
  VisionAdapter --> VisionAPI
  Pipeline --> OSS
  Gateway --> PG
  Session --> Redis
```

---

## 4. 核心流程

### 4.1 匿名会话

1. Web 首次访问生成 `session_id`（UUID），存入 `localStorage`
2. 请求头携带 `X-Session-Id`；缺失则 API 新建会话
3. Redis 记录 `last_seen`，TTL 72h，每次分析刷新
4. v1.5：`POST /v1/sessions/merge` 将匿名会话下 `analyses` 关联至 `user_id`

### 4.2 分析时序

```mermaid
sequenceDiagram
  participant U as 用户
  participant W as Web
  participant A as API
  participant P as 流水线
  participant O as 对象存储
  participant V as 视觉API

  U->>W: 选择照片
  W->>A: POST /v1/analyses
  A->>A: 限流校验
  A->>O: 存原图与缩略图
  A->>P: 执行分析
  P->>P: 解析 EXIF
  alt EXIF 含场景线索
    P->>P: scene 来自 EXIF
  else 线索不足
    P->>V: 场景分类
    V-->>P: 场景与置信度
  end
  alt 光圈/快门/ISO 有缺失
    P->>V: 参数估计
    V-->>P: 估计值与置信度
  end
  P->>P: 规则引擎生成建议
  P-->>A: AnalysisResult
  A->>A: 写入 PG
  A-->>W: 201 与完整结果
```

### 4.3 API（MVP）

```
POST   /v1/analyses                 # 上传并分析（multipart + X-Session-Id）
GET    /v1/analyses/{id}            # 获取单次结果
PATCH  /v1/analyses/{id}/scene      # 改场景，仅重算建议
GET    /v1/sessions/me/analyses     # 会话历史 ?limit=10
GET    /v1/health                   # 健康检查
```

**异步扩展预留：** 响应体含 `status: completed | processing | failed`。MVP 始终同步返回 `completed`；未来可改为 `202` + `job_id` 轮询，URL 不变。

---

## 5. 分析流水线

### 5.1 阶段

| 阶段 | 输出 | 外部 API |
|------|------|----------|
| 预处理 | 缩略图、哈希、格式校验 | 否 |
| EXIF 提取 | `exif_raw`、`params` | 否 |
| 场景判定 | `scene`、`scene_source`、`confidence` | 仅不足时 |
| 参数补全 | 缺失项 `value/source/confidence` | 仅缺失时 |
| 建议生成 | 五档 `suggestions`、解读文案 | 否 |
| 持久化 | `analyses` 行 | 否 |

### 5.2 标准化参数

展示字段：`aperture`、`shutter_speed`、`iso`、`focal_length`、`focal_length_35mm`、`exposure_bias`、`white_balance`、`flash`、`camera_make`、`camera_model`、`lens_model`。

后三项仅展示，不参与 MVP 建议逻辑。

每项结构：

```json
{
  "value": 2.8,
  "unit": "f",
  "source": "exif",
  "confidence": 1.0
}
```

- `source`：`exif` | `ai` | `inferred`
- `confidence` < 0.5 时，UI 标注「仅供参考」
- **冲突策略：** EXIF 存在则永不被 AI 覆盖

### 5.3 参数补全触发条件

当光圈、快门、ISO 三者中**至少一项缺失**时调用视觉 API。MVP **不**对焦距做 AI 估计（降低幻觉风险）。

### 5.4 场景判定

**枚举（8 类）：** `portrait` | `landscape` | `night` | `street` | `macro` | `sports` | `food` | `general`

**顺序：**

1. EXIF 规则表（YAML 配置）：人像模式、闪光+高 ISO、微距、运动模式等 → `scene_source = exif`
2. 视觉 API：缩略图分类 → `scene_source = ai`；置信度 < 0.6 降为 `general`
3. 用户改选 → `scene_source = user`，`confidence = 1.0`

### 5.5 规则建议引擎

- 输入：`scene` + 标准化参数（优先 `focal_length_35mm`）
- 输出：五档各一 `SuggestionBlock`（区间 + `tips` + 与当前参数的对比句）
- 实现：配置驱动（YAML/JSON），发版可调参无需改代码
- 手机档：按典型 24mm / 50mm 等效两套子模板

```json
{
  "device_tier": "full_frame",
  "label": "全画幅相机",
  "ranges": {
    "aperture": { "min": 1.8, "max": 2.8, "unit": "f" },
    "shutter_speed": { "min": 0.002, "max": 0.008, "unit": "s" },
    "iso": { "min": 100, "max": 400 }
  },
  "tips": ["人像虚化可优先 f/1.8–f/2.8", "快门建议高于 1/125s"]
}
```

### 5.6 结果页结构

- 缩略图 + 场景下拉（可改）
- 参数卡片（带来源徽章）
- 2–3 句通俗解读
- 五档设备 Tab/手风琴：区间 + 对比 tips
- 会话历史列表（同页或侧边）

---

## 6. 数据模型

### 6.1 ER（含 v2 预留）

```mermaid
erDiagram
  sessions ||--o{ analyses : contains
  users ||--o{ sessions : owns_v2
  users ||--o{ devices : owns_v2

  sessions {
    uuid id PK
    string client_fingerprint
    timestamp created_at
    timestamp expires_at
  }

  analyses {
    uuid id PK
    uuid session_id FK
    string status
    string scene
    string scene_source
    jsonb params
    jsonb suggestions
    jsonb exif_raw
    string image_oss_key
    string thumb_oss_key
    boolean partial
    timestamp created_at
    timestamp expires_at
  }

  users {
    uuid id PK
    string wechat_openid
    timestamp created_at
  }

  devices {
    uuid id PK
    uuid user_id FK
    string type
    string brand
    string model
    jsonb specs
  }
```

**MVP 表：** `sessions`、`analyses`  
**v1.5+ 表：** `users`、`devices`（可迁移时创建）

**索引：** `(session_id, created_at DESC)`、`(expires_at)`

**`analyses.status`：** `pending` | `completed` | `failed`（MVP 多为 `completed`）

---

## 7. 错误处理

| 场景 | HTTP | 用户提示 | 行为 |
|------|------|----------|------|
| 文件 > 20MB | 413 | 图片过大 | 不写 OSS |
| 格式不支持 | 415 | 暂支持 JPG/PNG/HEIC | — |
| EXIF 全无且 AI 失败 | 200 | 参数无法识别；仍给 general 建议 | `partial=true` |
| 视觉 API 超时/失败 | 200 | 场景暂不可用，已用通用场景 | `scene=general`，记告警 |
| 限流 | 429 | 今日次数已达上限 | Redis |
| OSS/DB 失败 | 503 | 服务繁忙 | 可重试，不扣限额 |
| 记录过期 | 404 | 记录已过期 | — |

原则：可部分成功则返回 200 + `partial`；仅整单不可恢复时 `failed`。

---

## 8. 安全与隐私

- 全站 HTTPS
- OSS 私有桶 + 短期签名 URL
- 到期 cron 删除 OSS 与 PG 记录
- 结果页展示机身型号；v2 提供「隐藏设备信息」选项
- `X-Session-Id` 仅为 UUID，不含 PII

---

## 9. 测试策略

| 层级 | 内容 |
|------|------|
| 单元 | EXIF 解析、EXIF 场景规则、建议引擎 |
| 集成 | 上传→分析；PATCH scene；Vision mock |
| 契约 | OpenAPI ↔ 前端类型 |
| E2E | Playwright：上传样张→断言结果与五档 Tab |
| Fixtures | 完整 EXIF / 无 EXIF / 人像 / 夜景 / HEIC 样张 |

CI：PR 跑单元+集成；main 跑 E2E。

---

## 10. 版本路线图

| 版本 | 能力 |
|------|------|
| **v1（MVP）** | Web 分析闭环、匿名会话、五档场景建议 |
| **v1.5** | 微信登录、会话合并、设备录入、按用户设备的建议 |
| **v2** | 个人图库、作品上传、微信小程序 |
| **v3** | 拍摄技能树（多维度评分、历史聚合） |

v1.5 建议引擎增加 `user_device` 维度：根据机身 ISO 表现、镜头最大光圈默认选中档位并收窄区间。

---

## 11. 未决实施项（实现阶段决定）

以下在设计层已留接口，具体选型在实施计划阶段敲定：

- 视觉 API 供应商（阿里云/腾讯云/火山等）
- 规则 YAML 初版数值（需用样张校准）
- 生产环境域名与 ICP/微信开放平台资质时间线（影响 v1.5）

---

## 12. 自检记录（2026-05-15）

- [x] 无 TBD/TODO 占位
- [x] 架构与 MVP 边界、API、流水线一致
- [x] 范围限定 v1，v2+ 仅路线图
- [x] 场景：EXIF 优先 → AI → 用户改选；PATCH 不重调视觉 API
- [x] 参数：EXIF 不覆盖；补全仅光圈/快门/ISO

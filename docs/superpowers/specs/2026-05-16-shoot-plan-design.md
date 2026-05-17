# 拍摄方案（参考片 → 今日怎么拍）— 产品设计规格

**日期：** 2026-05-16  
**状态：** 已批准（2026-05-16）  
**依赖：** `2026-05-15-photo-analysis-design.md`（MVP 已交付）  
**范围：** v1.6 能力包（在 MVP 上扩展，不替换现有分析闭环）

---

## 1. 产品愿景

在「读懂一张照片」的基础上，回答两个问题：

1. **参考片流程（主）：** 这张片是怎么拍的、呈现什么效果？**在今天**的天气与光照下，用**我的机身与镜头**，要怎么设参数才能接近同样效果？后期怎么调？
2. **出门流程（辅）：** 不上传照片，按场景/风格/文字描述目标效果，结合今日环境与器材，给出机内建议与后期方向。

**核心原则（已确认）：**  
**先完整分析参考片 → 再推导今日拍摄方案。** 今日建议必须显式引用参考片分析结论，不得与参考片分析并列成两条无关链路。

---

## 2. 已确认的产品决策

| 维度 | 决策 |
|------|------|
| 流程范围 | **C**：主流程（参考片）+ 辅流程（无参考片） |
| 叙事顺序 | 先「参考片分析」，后「今日拍摄方案」；UI 步骤条，第二步依赖第一步 |
| 天气/光照 | **C**：地点 + 时间自动拉取天气/日出日落；不准时可手动标签覆盖 |
| 器材 | **B**：多机身 + 多镜头档案；**先本机 localStorage**，后续再云端同步 |
| 账号 | **C**：暂不强制登录；换设备/清缓存丢失档案（用户已知悉） |
| 后期建议 | **A+B+C**：方向文案 + LR/手机可调项与近似值 + 风格预设（含 RAW/JPG 分路径） |
| 无参考片目标 | **A+B+C**：场景/风格标签 + 自由描述 + 可组合 |
| 技术路线 | **方案 3（混合）**：规则引擎保证可行与可解释；视觉/LLM 仅补氛围与自由描述（分 Phase 交付） |

---

## 3. 版本与分期

### 3.1 Phase 1（建议首版实现）

- 参考片分析增强（`reference_profile`）：在现有 EXIF/场景/解读上增加光线标签、明暗/色温倾向、效果一句话摘要。
- 今日上下文：天气 API + 手动光照覆盖；本机器材选择。
- **拍摄方案引擎（规则为主）**：EV/光圈/快门/ISO/曝光补偿映射到用户器材，每项带 `reason`。
- 后期输出三层：方向（A）+ LR/手机项（B）+ 2～3 个风格预设路径（C 子集）。
- 辅流程：场景 + 风格 + 可选文字 → 同一引擎（无参考片对比块）。
- Web：步骤条 UI、器材管理页（localStorage）、出门拍摄入口。

### 3.2 Phase 2

- 视觉/LLM：`target_look_summary`、自由描述理解、后期文案润色。
- 扩展风格预设库与 RAW/JPG 分支细化。
- 账号与云端设备库（微信或手机号，沿用 v1.5 路线图）。

### 3.3 明确不做（本规格内）

- 自动 GPS 反向地理编码的精确街区级定位（Phase 1 可用用户选城市/经纬度粗粒度）。
- 导出 Lightroom 预设文件（.xmp）。
- 替换 MVP 五档设备 Tab（保留；今日方案为**增量**区块）。

---

## 4. 用户流程

### 4.1 主流程：参考片 → 今日方案

```mermaid
flowchart LR
  upload[上传参考片]
  step1[步骤1 参考片分析]
  step2[步骤2 今日环境与器材]
  plan[今日拍摄方案]
  post[后期建议 A+B+C]

  upload --> step1
  step1 --> step2
  step2 --> plan
  plan --> post
```

**步骤 1 — 参考片分析（只读、先完成）**

展示内容（顺序固定）：

1. 机内参数卡片（沿用 MVP，`source` / `confidence`）。
2. 场景与光线：场景类型、光线类型（顺光/侧光/逆光/漫射/夜景等）、明暗与对比倾向、色温倾向（冷/中性/暖）。
3. **效果摘要** `target_look_summary`：一句话，如「浅景深人像、略欠曝、冷调、反差偏高」。
4. 可选：保留 MVP「五档设备参考」与「参数解读」，置于步骤 1 内，不进入步骤 2。

**步骤 2 — 今日拍摄方案（依赖步骤 1）**

用户补充/确认：

| 字段 | 说明 |
|------|------|
| 拍摄日期 | 默认今天；可参考片 EXIF 时间仅用于展示「参考片拍摄于…」 |
| 拍摄时段 | 早晨/上午/下午/黄金时刻/蓝调/夜间等；与天气 API 联动 |
| 地点 | 城市或经纬度（粗粒度）；驱动天气与日出日落 |
| 光照覆盖 | 可选标签覆盖自动结果：阴天、强光、室内窗光等 |
| 当前器材 | 从本机档案选 1 机身 + 1 镜头 |

输出：

- **建议机内设置** `camera_settings`：aperture、shutter_speed、iso、exposure_compensation、white_balance_mode 等；每项含 `value`、`unit`、`reason`、`vs_reference`（可选，如「参考 f/2.8 → 建议 f/4（等效景深）」）。
- **约束提示** `warnings`：超出手动范围、快门低于安全线、ISO 过高等。
- **后期建议** `post_edit`：见 §5.4。

**交互：** 步骤 2 在步骤 1 `status=completed` 前禁用；允许返回步骤 1 查看，修改场景时仅重算规则类字段（与 MVP PATCH 行为一致），不重复调用视觉 API。

### 4.2 辅流程：出门拍摄建议（无参考片）

入口：首页 **「出门拍摄建议」**（不上传文件）。

表单：场景（必选）+ 风格标签（多选）+ 可选自由描述 + 今日环境（同 4.1 步骤 2）+ 器材。

引擎输入为 `style_intent`（由标签与文字映射），跳过 `reference_profile`，其余与步骤 2 相同。

---

## 5. 系统 design

### 5.1 架构（在 MVP 上扩展）

```mermaid
flowchart TB
  subgraph web [Web]
    Gear[器材档案 localStorage]
    Step1[步骤1 参考片分析]
    Step2[步骤2 今日方案]
    Outing[出门拍摄表单]
  end

  subgraph api [API]
    Pipeline[现有分析流水线]
    RefProfile[reference_profile 构建]
    Weather[天气/日出日落适配器]
    ShootEngine[shoot_plan 规则引擎]
    PostTemplates[后期模板 A+B+C]
  end

  subgraph external [外部]
    WeatherAPI[天气 API]
    Vision[视觉 API Phase2]
  end

  Step1 --> Pipeline
  Pipeline --> RefProfile
  Step2 --> Weather
  Weather --> WeatherAPI
  RefProfile --> ShootEngine
  Gear --> Step2
  Step2 --> ShootEngine
  ShootEngine --> PostTemplates
  Outing --> ShootEngine
  Vision -.-> RefProfile
  Vision -.-> PostTemplates
```

### 5.2 核心数据结构

#### `reference_profile`（步骤 1 产出，可持久化在 `analyses` 行）

```json
{
  "params": { },
  "scene": "portrait",
  "scene_source": "exif",
  "scene_confidence": 0.95,
  "lighting": {
    "type": "side",
    "brightness": "normal",
    "contrast": "high",
    "color_temp": "cool"
  },
  "target_look_summary": "浅景深人像，略欠曝，冷调，反差偏高",
  "interpretation": "…"
}
```

- Phase 1：`lighting` 与 `target_look_summary` 由 EXIF 规则 + 场景 YAML 推断；Phase 2 视觉 API 可修正/润色。
- 与 MVP `params` / `interpretation` 兼容，为增量字段。

#### `shooting_context`（步骤 2 输入）

```json
{
  "date": "2026-05-16",
  "time_of_day": "golden_hour",
  "location": { "lat": 31.2, "lon": 121.5, "label": "上海" },
  "weather": {
    "summary": "多云",
    "cloud_cover": 0.7,
    "source": "api"
  },
  "lighting_override": ["overcast"],
  "ev_delta_vs_clear": 0.5
}
```

- `ev_delta_vs_clear`：规则引擎用于相对参考片或场景基准补偿。

#### `gear_profile`（本机档案，Phase 1 仅前端；API 请求体携带）

```json
{
  "id": "local-uuid",
  "body": {
    "brand": "Sony",
    "model": "A7 IV",
    "sensor_format": "full_frame",
    "iso_performance": "good"
  },
  "lens": {
    "name": "50mm F1.8",
    "focal_length_mm": 50,
    "max_aperture": 1.8,
    "zoom": false
  }
}
```

#### `shoot_plan`（步骤 2 / 出门流程输出）

```json
{
  "camera_settings": [
    {
      "key": "aperture",
      "value": 4.0,
      "unit": "f",
      "reason": "参考片 f/2.8；今日多云，为保留景深同时避免过曝，建议收至 f/4",
      "vs_reference": { "reference": 2.8, "delta_note": "器材最长焦段下最大光圈为 f/4" }
    }
  ],
  "warnings": ["快门 1/60s 低于安全手持建议，建议提高 ISO 或使用防抖"],
  "post_edit": {
    "direction": ["整体略提阴影，保持冷调，控制高光"],
    "lightroom_mobile": [
      { "panel": "基本", "item": "曝光", "delta": "-0.3", "note": "近似值" },
      { "panel": "基本", "item": "色温", "delta": "+300", "note": "近似值" }
    ],
    "presets": [
      {
        "id": "cool_portrait",
        "label": "冷调人像",
        "raw_path": ["…"],
        "jpg_path": ["…"]
      }
    ]
  }
}
```

### 5.3 拍摄方案引擎（规则层）

**输入：** `reference_profile` **或** `style_intent` + `shooting_context` + `gear_profile`。

**处理顺序：**

1. 解析**目标曝光意图**：自参考片 params 得到目标 EV 区间；无参考片时自场景×风格表。
2. **环境补偿**：`shooting_context.ev_delta`、时段（黄金时刻降对比需求等）、`lighting_override`。
3. **器材映射**：最大光圈、焦距、画幅、ISO 档位；将「目标」映射为可行三元组（光圈、快门、ISO），优先满足场景快门下限（如人像 > 1/125s）。
4. **冲突与裁剪**：若不可行，写入 `warnings` 并 `clamped=true`。
5. **后期模板**：按 `scene` + `lighting` + `style_tags` 选择 YAML 模板，填充 A/B/C 三层；B 层数值标注「近似，依直方图微调」。

**PATCH 场景（MVP 已有）：** 仅重算依赖 `scene` 的规则块（含五档建议与 `shoot_plan` 中场景相关项），**不**重跑参考片视觉分析。

### 5.4 后期建议（A+B+C）

| 层级 | 内容 | Phase |
|------|------|-------|
| A 方向 | 2～5 条自然语言 | 1 |
| B LR/手机 | 分组可调项 + 方向性 delta | 1 |
| C 预设路径 | 2～3 个命名风格；RAW 与 JPG 分步骤列表 | 1 子集；2 扩展 |

免责声明（UI 固定文案）：后期数值为参考，以直方图与显示器为准。

### 5.5 天气适配器

- **接口抽象：** `WeatherAdapter.get_conditions(lat, lon, datetime) -> weather_summary`。
- **Phase 1 实现：** 可插拔；开发环境 `MockWeatherAdapter`；生产对接一家国内友好 API（实施计划阶段选型）。
- **失败策略：** 降级为手动光照标签必选；`weather.source = manual_fallback`。
- **隐私：** 仅请求粗粒度坐标；不在服务端长期存储精确位置（可随 `shooting_context` 请求体 ephemeral 使用）。

---

## 6. API 扩展

在现有 `/v1/*` 上增量：

```
POST   /v1/analyses/{id}/shoot-plan     # 生成/更新今日方案（body: shooting_context + gear_profile）
GET    /v1/analyses/{id}/shoot-plan     # 获取已生成方案（可选缓存于 analyses.shoot_plan JSONB）

POST   /v1/shoot-plans/outing           # 无参考片：body: style_intent + shooting_context + gear_profile
```

**`POST /v1/analyses`（现有）：** 响应增加 `reference_profile`（或嵌入 analysis 详情）；**不**默认计算 `shoot_plan`（避免超时；由用户进入步骤 2 触发）。

**限流：** `shoot-plan` 生成计入每日分析限额或单独计数（默认与分析共用 20 次/日，可配置）。

**错误：**

| 场景 | HTTP | 行为 |
|------|------|------|
| 分析未完成 | 409 | 须先完成步骤 1 |
| 天气 API 失败 | 200 | `shoot_plan` 仍返回，依赖手动光照 |
| 器材参数非法 | 400 | 校验 focal_length、aperture 范围 |
| 限流 | 429 | 同 MVP |

---

## 7. 前端

### 7.1 页面

| 页面/区块 | 说明 |
|-----------|------|
| `/` | 保留上传；增加「出门拍摄建议」入口 |
| `/analyses/[id]` | 步骤条：① 参考片分析 ② 今日方案 |
| `/gear` 或侧栏抽屉 | 器材 CRUD（localStorage） |
| `/shoot/outing` | 辅流程表单与结果 |

### 7.2 本机存储

- Key：`photo_gear_profiles`（数组）、`photo_active_gear`（当前选中 id）。
- 结构见 §5.2 `gear_profile`。
- 请求 API 时整包 `gear_profile` 放入 body（Phase 1 无服务端设备表）。

### 7.3 与 MVP 关系

- 步骤 1 复用 `ParamCard`、`SceneSelect`、`DeviceTierTabs`（五档）等组件。
- 步骤 2 为新组件：`ShootContextForm`、`ShootPlanCard`、`PostEditTabs`（A/B/C）。

---

## 8. 数据模型扩展

**`analyses` 表增量（JSONB 可空）：**

| 字段 | 说明 |
|------|------|
| `reference_profile` | 步骤 1 增强结果 |
| `shoot_plan` | 最近一次生成的今日方案 |
| `shoot_context` | 用户提交的今日环境快照 |

**Phase 2+：** `devices` 表（`user_id` FK），与 v1.5 合并；`POST /v1/devices` CRUD。

---

## 9. 测试策略

| 层级 | 内容 |
|------|------|
| 单元 | EV 补偿表、器材 clamp、后期模板渲染 |
| 集成 | 分析完成 → POST shoot-plan；天气 mock 失败降级 |
| E2E | 上传样张 → 步骤 1 可见 → 填环境与器材 → 步骤 2 有 reason 与后期三层 |
| E2E 辅流程 | 出门表单 → 无参考片仍返回 shoot_plan |

---

## 10. 与路线图关系

| 版本 | 关系 |
|------|------|
| MVP v1 | 已完成；本规格不修改其核心边界 |
| v1.5（原） | 微信登录、云端设备库 → 并入本规格 Phase 2 |
| **v1.6（本规格）** | 拍摄方案 + 本机器材 + 天气混合 + 后期 A+B+C |
| v2 | 图库、小程序等仍按原路线图 |

---

## 11. 自检记录（2026-05-16）

- [x] 无 TBD/TODO 占位（天气供应商在 Phase 1 实施计划选型，已标明）
- [x] 主流程顺序：先参考片分析，后今日方案（用户已确认）
- [x] 决策表与 §2 用户选择一致
- [x] API 与 MVP PATCH/限流原则一致
- [x] Phase 1/2 范围清晰，可拆实施计划

---

## 12. 审阅后下一步

1. 用户审阅本文件并确认或修改。  
2. 调用 **writing-plans** 技能生成 `docs/superpowers/plans/2026-05-16-shoot-plan.md`。  
3. Phase 1 实施不得先于规格批准。

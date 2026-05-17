# 丰富照片参数与画面特征 — 产品设计规格

**日期：** 2026-05-17  
**状态：** 待审阅  
**依赖：** `2026-05-15-photo-analysis-design.md`（MVP）、`2026-05-16-shoot-plan-design.md`（v1.6 拍摄方案）  
**范围：** v1.7 增量（扩展参考片分析，不替换 MVP 闭环与 v1.6 主流程）

---

## 1. 产品愿景

在现有「读懂一张照片」能力上，让用户在**步骤 1（参考片分析）**看到更丰富、可解释的信息：

1. **机内/EXIF 参数更完整**（曝光补偿、白平衡、镜头与测光等）。
2. **可推算的技术量**（EV、安全快门、景深倾向等）。
3. **画面特征**（色彩、构图、透视/机位相关标签），规则与统计为主，视觉增强为辅。
4. **展示与解读**分组清晰，来源与置信度可见。

**核心原则（已确认）：**

- **EXIF 优先**：EXIF 有值则永不被 AI/规则覆盖。
- **规则为主**：色彩/构图/角度首版以 EXIF + 缩略图统计 + 场景规则推断；视觉/LLM 仅作 Phase 2 增强。
- **诚实标注**：推断项标 `source=inferred` 或 `ai`，`confidence` 低时 UI 提示「仅供参考」；机位等 Phase 1 无法可靠判断时用 `unknown`，不编造。
- **不改动 v1.6 主流程**：仍为先参考片分析 → 再今日拍摄方案；本规格只增强 `reference_profile` 与步骤 1 UI。

---

## 2. 已确认的产品决策

| 维度 | 决策 |
|------|------|
| 范围 | **D**：EXIF 补全 + 推算参数 + UI 分组 + 解读扩展 + 色彩/构图/角度 |
| Phase 1 优先 | ① EXIF 补读 ② 推算（EV、安全快门、景深）③ UI 分组 ④ 解读扩展 |
| 色彩/构图/角度 | Phase 1：EXIF + RGB/HSV 统计 + 规则；Phase 2：视觉结构化增强 |
| 技术路线 | **方案 C**：Phase 1 = 规则/EXIF/统计；Phase 2 = `analyze_photo_style` 润色/补全（与现有 LLM 开关一致） |
| 数据模型 | 保留 `AnalysisParams`；新增 `photo_attributes` 并列于 `reference_profile` |
| 与 `lighting` | 拍摄方案引擎仍用 `lighting`；步骤 1 展示以 `photo_attributes.color` 为主，避免重复文案 |

---

## 3. 版本与分期

### 3.1 Phase 1（首版）

- 扩充 `parse_exif` 与 `AnalysisParams` 填充。
- 新增 `photo_attributes` 构建器（derived / color / composition / angle）。
- 缩略图色彩统计（PIL，无新外部 API）。
- 扩展 `build_interpretation` 为机内 + 画面特征两段。
- Web：`ParamCard` 拆为「拍摄参数」「画面特征」；次要 EXIF 默认在「更多参数」可展开。
- 单元/集成/E2E 覆盖有 EXIF 与无 EXIF 样张。

### 3.2 Phase 2

- 视觉/LLM：`analyze_photo_style` 一次返回构图/机位等 JSON，仅补全 `unknown` 或低置信字段。
- 与 `LLM_POLISH_ENABLED` 或独立配置 `VISUAL_STYLE_ENABLED` 联动（实施计划选型）。
- 不替代 EXIF；冲突时以 EXIF 为准。

### 3.3 明确不做（本规格内）

- 交互式直方图、波形图。
- AI 输出主体像素坐标或框选。
- 用画面特征数值硬替换拍摄方案 EV 引擎。
- 出门辅流程（无参考片）的构图/机位分析（无图无可分析）。

---

## 4. 用户可见结果（步骤 1）

**顺序（在现有场景/光线/效果摘要前后关系不变前提下，插入区块）：**

1. **拍摄参数**（大卡）：光圈、快门、 ISO、等效焦距。
2. **更多参数**（可展开）：曝光补偿、白平衡、闪光灯、镜头型号、测光/曝光程序、对焦模式、机身/型号、像素尺寸等（有值才显示）。
3. **推算参考**：EV、安全快门、景深倾向、曝光风险（标签 + 一句说明）。
4. **画面特征**  
   - 色彩：明暗倾向、饱和度、冷暖、反差、白平衡模式、色彩空间（有则显示）  
   - 构图：横竖方、画幅比例类、景别、对称性（多为 unknown）  
   - 透视/角度：焦段透视感、机位（常为 unknown）、地平线倾斜（有 Orientation 时）
5. **场景与光线**（现有 `ReferenceProfileSummary` / `lighting`）。
6. **效果摘要** `target_look_summary`。
7. MVP 五档建议与参数解读（解读文案已扩展）。

---

## 5. 数据模型

### 5.1 复用 `ParamField`

与 MVP 一致：

```json
{
  "value": 2.8,
  "unit": "f",
  "source": "exif",
  "confidence": 1.0
}
```

- `source`：`exif` | `ai` | `inferred`
- `confidence` ∈ [0, 1]；UI 在 &lt; 0.5 时显示「仅供参考」

### 5.2 `AnalysisParams`（扩充）

| 字段 | 说明 | Phase 1 EXIF |
|------|------|----------------|
| `aperture` | 光圈 | `FNumber` |
| `shutter_speed` | 快门（秒） | `ExposureTime` |
| `iso` | ISO | `ISOSpeedRatings` |
| `focal_length` | 实际焦距 mm | `FocalLength` |
| `focal_length_35mm` | 等效焦距 mm | `FocalLengthIn35mmFilm` |
| `exposure_bias` | 曝光补偿 EV | `ExposureBiasValue` |
| `white_balance` | 白平衡 | `WhiteBalance` / `ColorTemperature` |
| `flash` | 闪光灯 | `Flash`（解析为 fired/not） |
| `lens_model` | 镜头 | `LensModel` |
| `metering_mode` | 测光模式 | `MeteringMode` |
| `exposure_program` | 曝光程序 | `ExposureProgram` |
| `focus_mode` | 对焦模式 | `FocusMode`（厂商差异，有则读） |
| `camera_make` / `camera_model` | 机身 | `Make` / `Model` |
| `image_width` / `image_height` | 像素 | 文件尺寸 / EXIF |

**冲突策略（继承 MVP）：** 上述字段若 EXIF 已填充，视觉 `estimate_params` **不得覆盖**。

### 5.3 `PhotoAttributes`（新增）

```text
photo_attributes
├── derived
├── color
├── composition
└── angle
```

各子对象为 **具名标签字段**，值为 `AttributeField`（与 `ParamField` 同构，允许 `value` 为 string enum）。

#### 5.3.1 `derived`

| 字段 | 类型 | 说明 |
|------|------|------|
| `ev` | float | APEX 近似：Ev ≈ log2(N²/t) − log2(ISO/100) |
| `safe_shutter_s` | float | 1 / (focal_eff_mm × crop_factor_coef)；无焦段时用 35mm 默认 |
| `dof_hint` | enum | `shallow` \| `moderate` \| `deep` |
| `exposure_risk` | enum | `under` \| `ok` \| `over` |

`crop_factor_coef` 默认 1.0（全画幅等效）；无机身画幅信息时用保守系数。

**景深规则（示例）：** f ≤ 2.8 且 focal_eff ≤ 85 → shallow；f ≥ 8 → deep；其余 moderate。

#### 5.3.2 `color`

| 字段 | enum | Phase 1 来源 |
|------|------|----------------|
| `brightness_tone` | under \| normal \| over | `exposure_bias` + RGB 均值 |
| `saturation` | low \| normal \| high | 缩略图 HSV |
| `warmth` | cool \| neutral \| warm | R/B 比 + 与 lighting 对齐 |
| `contrast_level` | low \| normal \| high | 亮度标准差或复用 lighting.contrast |
| `wb_mode` | string 或 enum | EXIF WhiteBalance |
| `color_space` | string | EXIF ColorSpace，有则展示 |

#### 5.3.3 `composition`

| 字段 | enum | Phase 1 来源 |
|------|------|----------------|
| `orientation` | landscape \| portrait \| square | 宽高比 |
| `aspect_class` | wide \| standard \| tall | 比例区间（如 &gt;1.5 wide） |
| `framing` | tight \| medium \| wide | 焦段 + 场景 YAML |
| `subject_scale` | close \| mid \| far | 场景 + 焦段规则 |
| `symmetry_hint` | symmetric \| asymmetric \| unknown | Phase 1 默认 unknown |

#### 5.3.4 `angle`

| 字段 | enum | Phase 1 来源 |
|------|------|----------------|
| `focal_perspective` | wide_distortion \| natural \| compressed | 等效焦段 &lt;24 / 24–70 / &gt;70 |
| `camera_height` | low \| eye_level \| high \| unknown | Phase 1 默认 unknown |
| `horizon_tilt` | level \| tilted \| unknown | EXIF Orientation ≠ 1 时可 tilted |

### 5.4 `ReferenceProfile` 扩展

```python
class ReferenceProfile(BaseModel):
    params: AnalysisParams
    photo_attributes: PhotoAttributes  # 新增
    scene: str
    scene_source: str
    scene_confidence: float
    lighting: LightingProfile          # 保留，供 shoot_plan 引擎
    target_look_summary: str
    interpretation: str
    summary_source: Optional["rules" | "llm"]
```

`analyses.params` JSON 可继续只存 `AnalysisParams`；`reference_profile` JSON 存完整 `ReferenceProfile`（含 `photo_attributes`）。

### 5.5 Phase 2 视觉输出（预留）

`analyze_photo_style(thumb) -> StyleAnalysis`：

| 字段 | 说明 |
|------|------|
| `subject_position` | 如 `left_third` / `center` / `right_third` |
| `camera_height` | 补全 low / eye_level / high |
| `symmetry_hint` | 补全 symmetric / asymmetric |

合并规则：仅当 Phase 1 字段为 `unknown` 或 confidence &lt; 0.5 时写入；`source=ai`。

---

## 6. 流水线

```mermaid
flowchart TD
  upload[上传图像]
  exif[EXIF 扩充解析]
  thumb[缩略图]
  stats[RGB/HSV 统计]
  scene[场景判定]
  ai_fill[参数补全 仅缺失项]
  attrs[构建 photo_attributes]
  ref[reference_profile]
  interp[双段解读]

  upload --> exif
  upload --> thumb
  thumb --> stats
  thumb --> scene
  exif --> ai_fill
  scene --> attrs
  exif --> attrs
  stats --> attrs
  ai_fill --> ref
  attrs --> ref
  ref --> interp
```

**阶段说明：**

| 阶段 | 输出 | 外部 API |
|------|------|----------|
| EXIF 扩充 | `params` + `exif_raw` | 否 |
| 缩略图统计 | color 部分字段 | 否 |
| 场景判定 | `scene`（现有） | 仅不足时 |
| 参数补全 | 光圈/快门/ISO 缺失项 | 仅缺失时 |
| photo_attributes | derived/color/composition/angle | 否 |
| reference 构建 | `lighting` + `target_look_summary` | 否 |
| Phase 2 视觉 | 补全 style 字段 | 可选 |

---

## 7. 解读文案

`build_interpretation(params, photo_attributes)` 返回一段或两段拼接（前端可拆两个 `<p>`）：

**机内段（≤4 句）：** 光圈景深、快门手持、ISO 噪点、曝光补偿、安全快门提示。

**画面段（≤3 句）：** 冷暖/饱和度、景别与画幅、透视感；`camera_height=unknown` 时不写机位。

示例：  
「光圈 f/2.8 景深较浅。快门 1/200s 利于手持。整体略偏冷、饱和度适中。竖幅近景，透视自然。」

---

## 8. 前端

### 8.1 组件

| 组件 | 说明 |
|------|------|
| `ParamCard` | 拆为 `ShootingParamsSection` + `PhotoAttributesSection`（或子区块） |
| `DerivedParamsStrip` | EV / 安全快门 / 景深 / 曝光风险 |
| `PhotoAttributesSection` | 色彩 / 构图 / 透视 标签组 |
| `ReferenceProfileSummary` | 与 color 去重展示 |

### 8.2 标签与来源

- 复用 `PARAM_LABELS` 并扩展 `ATTRIBUTE_LABELS`（`config` 或 `lib/constants.ts`）。
- 来源徽章：exif 绿色；inferred/ai 琥珀色。

### 8.3 与步骤 2

- `PlanCompareTable` 仍对比 `aperture`、`shutter_speed`、`iso`、`focal_length_35mm`（有参考值时）。
- 拍摄方案 `reason` 可引用 `photo_attributes.color.warmth` 等（文案级，无数值硬绑）。

---

## 9. API

### 9.1 响应扩展

`GET /v1/analyses/{id}`、`POST /v1/analyses` 的 `reference_profile`（若已生成）含 `photo_attributes`。

分析完成时 `reference_profile` 在现有 builder 中一并写入（与 v1.6 一致）。

### 9.2 兼容性

- 旧记录无 `photo_attributes`：前端按可选字段处理，不展示「画面特征」空壳。
- 无 DB 迁移强制：仅存 JSON；若 `analyses` 表无独立列则仅 `reference_profile` 内嵌。

### 9.3 配置（Phase 2）

`GET /v1/config` 可增加 `visual_style_enhance: bool`（实施计划决定是否与 `llm_polish` 共用）。

---

## 10. 规则与配置

新增或扩展 YAML（实施计划落盘）：

| 文件 | 用途 |
|------|------|
| `config/rules/photo_attributes.yaml` | 景别、framing、饱和度阈值、焦段透视分界 |
| `config/rules/lighting_inference.yaml` | 现有；`lighting.contrast` 与 `color.contrast_level` 同步策略 |

---

## 11. 测试策略

| 层级 | 内容 |
|------|------|
| 单元 | EXIF 新标签解析；EV/安全快门/景深；RGB 统计边界；orientation 判定 |
| 集成 | `with_exif.jpg` → `photo_attributes.derived.ev` 存在；无 EXIF 图 → 仅 inferred 且 confidence 偏低 |
| E2E | 上传后见「画面特征」；展开「更多参数」见曝光补偿（有 EXIF 时） |

**Fixtures：** 扩展现有 `with_exif.jpg` 元数据（若缺标签则在 `generate_fixture.py` 写入更多 EXIF 字段）。

---

## 12. 与路线图关系

| 版本 | 关系 |
|------|------|
| MVP v1 | `AnalysisParams` 基础字段 |
| v1.6 | `reference_profile.lighting` + 拍摄方案 |
| **v1.7（本规格）** | `photo_attributes` + EXIF 扩充 + 步骤 1 UI |
| v1.6 Phase 2 / 本规格 Phase 2 | 视觉增强构图/机位 |

---

## 13. 自检记录（2026-05-17）

- [x] 无 TBD/TODO 占位
- [x] Phase 1/2 边界清晰；机位 Phase 1 默认 unknown 已写明
- [x] 与 MVP EXIF 优先、v1.6 主流程无矛盾
- [x] `lighting` 与 `photo_attributes.color` 职责已区分
- [x] 范围适合单份实施计划（可拆 Task：schema → exif → stats → builder → web → test）

---

## 14. 审阅后下一步

1. 用户审阅本文件并确认或修改。  
2. 调用 **writing-plans** 生成 `docs/superpowers/plans/2026-05-17-rich-photo-params.md`。  
3. 实施不得先于规格批准。

export type ParamSource = "exif" | "ai" | "inferred";

export interface ParamField {
  value: number | string | boolean | null;
  unit?: string | null;
  source: ParamSource;
  confidence: number;
}

export interface AnalysisParams {
  aperture?: ParamField | null;
  shutter_speed?: ParamField | null;
  iso?: ParamField | null;
  focal_length?: ParamField | null;
  focal_length_35mm?: ParamField | null;
  exposure_bias?: ParamField | null;
  white_balance?: ParamField | null;
  flash?: ParamField | null;
  camera_make?: ParamField | null;
  camera_model?: ParamField | null;
  lens_model?: ParamField | null;
}

export interface SuggestionBlock {
  device_tier: string;
  label: string;
  ranges: Record<string, { min?: number; max?: number; unit?: string }>;
  tips: string[];
}

export interface LightingProfile {
  type: string;
  brightness: string;
  contrast: string;
  color_temp: string;
}

export interface ReferenceProfile {
  params: AnalysisParams;
  scene: string;
  scene_source: string;
  scene_confidence: number;
  lighting: LightingProfile;
  target_look_summary: string;
  interpretation: string;
  summary_source?: "rules" | "llm";
}

export interface LocationInput {
  lat: number;
  lon: number;
  label?: string;
}

export interface WeatherSummary {
  summary: string;
  cloud_cover?: number | null;
  source: string;
}

export interface ShootingContext {
  date: string;
  time_of_day: string;
  location: LocationInput;
  lighting_override: string[];
  weather?: WeatherSummary | null;
  ev_delta_vs_clear?: number;
}

export interface GearBody {
  brand: string;
  model: string;
  sensor_format: "phone" | "m43" | "aps_c" | "full_frame" | "medium_format";
  iso_performance: "good" | "normal" | "poor";
}

export interface GearLens {
  name: string;
  focal_length_mm: number;
  max_aperture: number;
  zoom: boolean;
}

export interface GearProfile {
  id: string;
  body: GearBody;
  lens: GearLens;
}

export interface StyleIntent {
  scene: string;
  style_tags: string[];
  description: string;
}

export interface VsReference {
  reference?: number | null;
  delta_note: string;
}

export interface CameraSetting {
  key: string;
  value: number | string;
  unit?: string | null;
  reason: string;
  vs_reference?: VsReference | null;
  clamped?: boolean;
}

export interface LrMobileItem {
  panel: string;
  item: string;
  delta: string;
  note?: string;
}

export interface PostPreset {
  id: string;
  label: string;
  raw_path: string[];
  jpg_path: string[];
}

export interface PostEdit {
  direction: string[];
  lightroom_mobile: LrMobileItem[];
  presets: PostPreset[];
}

export interface ShootPlan {
  camera_settings: CameraSetting[];
  warnings: string[];
  post_edit: PostEdit;
}

export interface AnalysisResponse {
  id: string;
  status: string;
  scene: string;
  scene_source: string;
  scene_confidence: number;
  params: AnalysisParams;
  suggestions: SuggestionBlock[];
  interpretation: string;
  partial: boolean;
  thumb_url: string;
  reference_profile?: ReferenceProfile | null;
  has_shoot_plan?: boolean;
  saved_shooting_context?: ShootingContext | null;
  saved_gear_profile?: GearProfile | null;
  reference_captured_at?: string | null;
}

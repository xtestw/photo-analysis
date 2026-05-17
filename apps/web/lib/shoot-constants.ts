export const TIME_OF_DAY_OPTIONS = [
  { id: "morning", label: "早晨" },
  { id: "midday", label: "正午" },
  { id: "afternoon", label: "下午" },
  { id: "golden_hour", label: "黄金时刻" },
  { id: "blue_hour", label: "蓝调时刻" },
  { id: "night", label: "夜间" },
];

export const LIGHTING_OVERRIDES = [
  { id: "overcast", label: "阴天" },
  { id: "cloudy", label: "多云" },
  { id: "sunny", label: "晴天" },
  { id: "harsh_sun", label: "强光" },
  { id: "indoor_window", label: "室内窗光" },
  { id: "shade", label: "阴影处" },
];

export const STYLE_TAGS: Record<string, { id: string; label: string }[]> = {
  portrait: [
    { id: "creamy", label: "奶油肌" },
    { id: "cinematic", label: "电影感" },
    { id: "film", label: "胶片感" },
  ],
  landscape: [
    { id: "vivid", label: "通透鲜艳" },
    { id: "film", label: "胶片" },
    { id: "minimalist", label: "极简" },
  ],
  night: [
    { id: "cityscape", label: "城市夜景" },
    { id: "astro", label: "星空" },
  ],
  street: [
    { id: "film", label: "胶片街拍" },
    { id: "documentary", label: "纪实" },
  ],
  food: [
    { id: "appetizing", label: "食欲暖调" },
    { id: "minimal", label: "简约留白" },
  ],
  macro: [
    { id: "detail", label: "细节质感" },
  ],
  sports: [
    { id: "freeze", label: "凝固瞬间" },
  ],
  general: [],
};

import type { ShootingContext } from "./types";

export function defaultShootingContext(): ShootingContext {
  const today = new Date().toISOString().slice(0, 10);
  return {
    date: today,
    time_of_day: "afternoon",
    location: { lat: 31.23, lon: 121.47, label: "上海" },
    lighting_override: ["cloudy"],
  };
}

export const LIGHTING_TYPE_LABELS: Record<string, string> = {
  front: "顺光",
  side: "侧光",
  back: "逆光",
  diffused: "漫射光",
  night: "夜景光",
  unknown: "光线未明",
};

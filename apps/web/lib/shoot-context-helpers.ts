import type { GearProfile, ShootingContext } from "./types";
import { LIGHTING_OVERRIDES, TIME_OF_DAY_OPTIONS } from "./shoot-constants";

export const CITY_PRESETS = [
  { label: "上海", lat: 31.23, lon: 121.47 },
  { label: "北京", lat: 39.9, lon: 116.4 },
  { label: "广州", lat: 23.13, lon: 113.26 },
  { label: "深圳", lat: 22.54, lon: 114.06 },
  { label: "成都", lat: 30.57, lon: 104.07 },
  { label: "杭州", lat: 30.25, lon: 120.17 },
];

/** 根据当前时刻推断拍摄时段 */
export function inferTimeOfDay(date = new Date()): string {
  const h = date.getHours();
  if (h >= 5 && h < 9) return "morning";
  if (h >= 9 && h < 11) return "midday";
  if (h >= 11 && h < 17) return "afternoon";
  if (h >= 17 && h < 19) return "golden_hour";
  if (h >= 19 && h < 20) return "blue_hour";
  return "night";
}

export function buildSmartShootingContext(
  partial?: Partial<ShootingContext>
): ShootingContext {
  const today = new Date().toISOString().slice(0, 10);
  const preset = CITY_PRESETS[0];
  const baseLocation = { lat: preset.lat, lon: preset.lon, label: preset.label };
  const lighting =
    partial?.lighting_override && partial.lighting_override.length > 0
      ? partial.lighting_override
      : ["cloudy"];
  return {
    ...partial,
    date: partial?.date ?? today,
    time_of_day: partial?.time_of_day ?? inferTimeOfDay(),
    location: { ...baseLocation, ...partial?.location },
    lighting_override: lighting,
  };
}

export function applyCityPreset(
  ctx: ShootingContext,
  city: (typeof CITY_PRESETS)[number]
): ShootingContext {
  return {
    ...ctx,
    location: { lat: city.lat, lon: city.lon, label: city.label },
  };
}

export function toggleLightingTag(ctx: ShootingContext, id: string): ShootingContext {
  const set = new Set(ctx.lighting_override);
  if (set.has(id)) set.delete(id);
  else set.add(id);
  return { ...ctx, lighting_override: Array.from(set) };
}

export function lightingLabel(id: string): string {
  return LIGHTING_OVERRIDES.find((o) => o.id === id)?.label ?? id;
}

export function timeOfDayLabel(id: string): string {
  return TIME_OF_DAY_OPTIONS.find((o) => o.id === id)?.label ?? id;
}

/** 用于确认卡片的一行摘要 */
export function formatShootContextSummary(
  ctx: ShootingContext,
  gear?: GearProfile | null
): string[] {
  const chips: string[] = [];
  const place = ctx.location.label?.trim() || "未设城市";
  chips.push(place);
  chips.push(timeOfDayLabel(ctx.time_of_day));
  if (ctx.lighting_override.length > 0) {
    chips.push(ctx.lighting_override.map(lightingLabel).join("/"));
  } else {
    chips.push("光照自动");
  }
  if (ctx.weather?.summary) {
    const short =
      ctx.weather.summary.length > 12
        ? `${ctx.weather.summary.slice(0, 12)}…`
        : ctx.weather.summary;
    chips.push(short);
  }
  if (gear) {
    const body = [gear.body.brand, gear.body.model].filter(Boolean).join(" ") || "机身";
    chips.push(`${body} · ${gear.lens.name || "镜头"}`);
  }
  return chips;
}

export async function tryGeolocation(
  ctx: ShootingContext
): Promise<ShootingContext | null> {
  if (typeof navigator === "undefined" || !navigator.geolocation) return null;
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          ...ctx,
          location: {
            lat: pos.coords.latitude,
            lon: pos.coords.longitude,
            label: ctx.location.label || "当前位置",
          },
        });
      },
      () => resolve(null),
      { timeout: 8000, maximumAge: 60_000 }
    );
  });
}

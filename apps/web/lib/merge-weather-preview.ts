import type { ShootingContext } from "./types";

/** 合并天气预检结果，保留用户已选的手动光照 */
export function mergeWeatherPreview(
  prev: ShootingContext,
  next: ShootingContext
): ShootingContext {
  return {
    ...prev,
    weather: next.weather,
    lighting_override:
      prev.lighting_override.length > 0 ? prev.lighting_override : next.lighting_override,
    ev_delta_vs_clear: next.ev_delta_vs_clear ?? prev.ev_delta_vs_clear,
  };
}

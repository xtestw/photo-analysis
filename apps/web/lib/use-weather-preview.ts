"use client";

import { useEffect, useRef } from "react";
import { previewShootContext } from "./api";
import type { ShootingContext } from "./types";

type Options = {
  enabled: boolean;
  ctx: ShootingContext;
  /** 收到预检结果；请用 setState(prev => mergeWeatherPreview(prev, next)) 合并 */
  onUpdate: (preview: ShootingContext) => void;
  onLoading?: (loading: boolean) => void;
  debounceMs?: number;
};

/** 地点/日期变化时预拉天气（不消耗方案生成限额） */
export function useWeatherPreview({
  enabled,
  ctx,
  onUpdate,
  onLoading,
  debounceMs = 700,
}: Options) {
  const onUpdateRef = useRef(onUpdate);
  onUpdateRef.current = onUpdate;

  useEffect(() => {
    if (!enabled) return;
    const { lat, lon } = ctx.location;
    if (lat == null || lon == null) return;

    const handle = window.setTimeout(() => {
      onLoading?.(true);
      previewShootContext(ctx)
        .then((next) => {
          onUpdateRef.current(next);
        })
        .catch(() => {
          /* 预检失败时静默，生成时仍会重试 */
        })
        .finally(() => onLoading?.(false));
    }, debounceMs);

    return () => window.clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 仅随环境关键字段变化
  }, [
    enabled,
    ctx.date,
    ctx.time_of_day,
    ctx.location.lat,
    ctx.location.lon,
    ctx.location.label,
    debounceMs,
  ]);
}

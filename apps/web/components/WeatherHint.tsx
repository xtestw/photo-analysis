import type { WeatherSummary } from "@/lib/types";

type Props = {
  weather: WeatherSummary | null | undefined;
};

export function WeatherHint({ weather }: Props) {
  if (!weather?.summary) return null;
  const isFallback = weather.source === "manual_fallback";
  return (
    <p className="rounded-lg bg-sky-500/10 px-3 py-2 text-xs text-sky-200/90 ring-1 ring-sky-500/20">
      <span className="font-medium text-sky-300/90">今日天气 </span>
      {weather.summary}
      {isFallback ? (
        <span className="text-sky-400/60"> · 未能拉取实时天气，已按光照标签推算</span>
      ) : (
        <span className="text-sky-400/60"> · 生成方案时已写入</span>
      )}
    </p>
  );
}

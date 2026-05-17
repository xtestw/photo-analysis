import type { AnalysisParams, ParamField } from "@/lib/types";
import { PARAM_LABELS } from "@/lib/constants";
import { formatParamValue } from "@/lib/format";

const PRIMARY_KEYS = new Set(["aperture", "shutter_speed", "iso", "focal_length_35mm"]);

function SourceBadge({ source, confidence }: { source: string; confidence: number }) {
  const low = confidence < 0.5;
  const isExif = source === "exif";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
        isExif
          ? "bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/20"
          : "bg-amber-500/15 text-amber-400 ring-1 ring-amber-500/20"
      }`}
    >
      {source}
      {low && <span className="normal-case text-zinc-500">· 仅供参考</span>}
    </span>
  );
}

export function ParamCard({ params }: { params: AnalysisParams }) {
  const entries = Object.entries(params).filter(
    ([, v]) => v != null && v.value != null
  ) as [string, ParamField][];

  if (!entries.length) {
    return (
      <div className="glass-card p-6 text-center">
        <p className="text-sm text-zinc-400">未能从照片中读取拍摄参数</p>
        <p className="mt-2 text-xs text-zinc-600">
          可能 EXIF 已被社交平台移除，可查看下方场景化建议作为参考
        </p>
      </div>
    );
  }

  const primary = entries.filter(([k]) => PRIMARY_KEYS.has(k));
  const secondary = entries.filter(([k]) => !PRIMARY_KEYS.has(k));

  const renderTile = ([key, field]: [string, ParamField], large: boolean) => (
    <div
      key={key}
      className={`glass-card p-4 ${large ? "sm:col-span-1" : ""} ${
        large ? "ring-1 ring-amber-500/10" : ""
      }`}
    >
      <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
        {PARAM_LABELS[key] ?? key}
      </p>
      <p
        className={`mt-1 font-mono font-semibold tracking-tight text-zinc-50 ${
          large ? "text-2xl sm:text-3xl" : "text-lg"
        }`}
      >
        {formatParamValue(key, field)}
      </p>
      <div className="mt-3">
        <SourceBadge source={field.source} confidence={field.confidence} />
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {primary.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {primary.map((e) => renderTile(e, true))}
        </div>
      )}
      {secondary.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {secondary.map((e) => renderTile(e, false))}
        </div>
      )}
    </div>
  );
}

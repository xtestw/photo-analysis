"use client";

import type { ShootPlan } from "@/lib/types";
import { PARAM_LABELS } from "@/lib/constants";

const KEY_LABELS: Record<string, string> = {
  ...PARAM_LABELS,
  white_balance_mode: "白平衡",
};

function formatRefValue(key: string, ref: number) {
  if (key === "shutter_speed") {
    return ref >= 1 ? `${ref}s` : `1/${Math.round(1 / ref)}s`;
  }
  if (key === "aperture") return `f/${ref}`;
  return String(ref);
}

function formatValue(key: string, value: number | string, unit?: string | null) {
  if (key === "shutter_speed" && typeof value === "number") {
    return value >= 1 ? `${value}s` : `1/${Math.round(1 / value)}s`;
  }
  if (key === "aperture" && typeof value === "number") return `f/${value}`;
  if (unit) return `${value} ${unit}`;
  return String(value);
}

export function ShootPlanCard({ plan }: { plan: ShootPlan }) {
  return (
    <div className="space-y-4">
      <h2 className="section-title">建议机内设置</h2>
      <p className="text-xs text-zinc-500">
        基于参考片分析结论，结合今日环境与您的器材映射
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {plan.camera_settings.map((s) => (
          <div key={s.key} className="glass-card p-4 ring-1 ring-amber-500/10">
            <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              {KEY_LABELS[s.key] ?? s.key}
            </p>
            <p className="mt-1 font-mono text-2xl font-semibold text-amber-400/90">
              {formatValue(s.key, s.value, s.unit)}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-zinc-400">{s.reason}</p>
            {s.vs_reference?.reference != null && (
              <p className="mt-2 rounded-lg bg-zinc-950/60 px-2.5 py-1.5 text-[11px] text-zinc-500">
                <span className="text-zinc-400">参考片 </span>
                {formatRefValue(s.key, Number(s.vs_reference.reference))}
                {s.vs_reference.delta_note ? (
                  <span className="text-zinc-500"> · {s.vs_reference.delta_note}</span>
                ) : null}
              </p>
            )}
          </div>
        ))}
      </div>
      {plan.warnings.length > 0 && (
        <ul className="rounded-xl bg-amber-500/10 p-4 text-sm text-amber-200 ring-1 ring-amber-500/20">
          {plan.warnings.map((w) => (
            <li key={w} className="list-disc ml-4">
              {w}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

"use client";

import type { AnalysisParams, ShootPlan } from "@/lib/types";
import { PARAM_LABELS } from "@/lib/constants";
import { formatParamValue } from "@/lib/format";

const COMPARE_KEYS = ["aperture", "shutter_speed", "iso", "focal_length_35mm"] as const;

function planValue(plan: ShootPlan, key: string): string | null {
  const s = plan.camera_settings.find((c) => c.key === key);
  if (!s) return null;
  if (key === "shutter_speed" && typeof s.value === "number") {
    return s.value >= 1 ? `${s.value}s` : `1/${Math.round(1 / s.value)}s`;
  }
  if (key === "aperture" && typeof s.value === "number") return `f/${s.value}`;
  if (s.unit) return `${s.value} ${s.unit}`;
  return String(s.value);
}

type Props = {
  referenceParams: AnalysisParams;
  plan: ShootPlan;
};

export function PlanCompareTable({ referenceParams, plan }: Props) {
  const rows = COMPARE_KEYS.map((key) => {
    const refField = referenceParams[key];
    const ref =
      refField?.value != null ? formatParamValue(key, refField) : null;
    const today = planValue(plan, key);
    if (!ref && !today) return null;
    return { key, label: PARAM_LABELS[key] ?? key, ref, today };
  }).filter(Boolean) as {
    key: string;
    label: string;
    ref: string | null;
    today: string | null;
  }[];

  if (!rows.length) return null;

  return (
    <div className="glass-card overflow-hidden p-0">
      <p className="section-title border-b border-white/5 px-4 py-3">参考片 vs 今日建议</p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[280px] text-sm">
          <thead>
            <tr className="text-left text-xs text-zinc-500">
              <th className="px-4 py-2 font-medium">参数</th>
              <th className="px-4 py-2 font-medium">参考片</th>
              <th className="px-4 py-2 font-medium text-amber-400/90">今日建议</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className="border-t border-white/5">
                <td className="px-4 py-2.5 text-zinc-400">{r.label}</td>
                <td className="px-4 py-2.5 font-mono text-zinc-300">{r.ref ?? "—"}</td>
                <td className="px-4 py-2.5 font-mono text-amber-400/90">{r.today ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

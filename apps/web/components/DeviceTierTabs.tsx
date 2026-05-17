"use client";

import { useState } from "react";
import type { SuggestionBlock } from "@/lib/types";
import { RANGE_LABELS } from "@/lib/constants";

function formatRange(key: string, r: { min?: number; max?: number; unit?: string }) {
  if (r.min == null || r.max == null) return "—";
  const unit = r.unit ?? "";
  if (key === "shutter_speed") {
    const fmt = (s: number) => (s >= 1 ? `${s}s` : `1/${Math.round(1 / s)}s`);
    return `${fmt(r.min)} – ${fmt(r.max)}`;
  }
  if (key === "aperture") return `f/${r.min} – f/${r.max}`;
  return `${r.min} – ${r.max} ${unit}`.trim();
}

export function DeviceTierTabs({ suggestions }: { suggestions: SuggestionBlock[] }) {
  const [active, setActive] = useState(0);
  const block = suggestions[active];
  if (!block) return null;

  return (
    <div>
      <div className="flex gap-1 overflow-x-auto rounded-xl bg-zinc-950/50 p-1 ring-1 ring-white/5">
        {suggestions.map((s, i) => (
          <button
            key={s.device_tier}
            type="button"
            role="tab"
            aria-selected={i === active}
            onClick={() => setActive(i)}
            className={`shrink-0 rounded-lg px-4 py-2.5 text-sm font-medium transition-all ${
              i === active
                ? "bg-gradient-to-r from-amber-500 to-orange-600 text-zinc-950 shadow-md"
                : "text-zinc-400 hover:bg-white/5 hover:text-zinc-200"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>
      <div className="mt-5 space-y-5 rounded-xl bg-zinc-950/40 p-5 ring-1 ring-white/5">
        <div className="grid gap-3 sm:grid-cols-3">
          {Object.entries(block.ranges).map(([k, r]) => (
            <div key={k} className="rounded-lg bg-zinc-900/60 px-4 py-3 ring-1 ring-white/5">
              <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                {RANGE_LABELS[k] ?? k}
              </p>
              <p className="mt-1 font-mono text-sm font-semibold text-amber-400/90">
                {formatRange(k, r)}
              </p>
            </div>
          ))}
        </div>
        <ul className="space-y-2 border-t border-white/5 pt-4">
          {block.tips.map((tip) => (
            <li key={tip} className="flex gap-2 text-sm leading-relaxed text-zinc-300">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber-500" />
              {tip}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

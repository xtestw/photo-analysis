"use client";

import type { ReferenceProfile } from "@/lib/types";
import { LIGHTING_TYPE_LABELS } from "@/lib/shoot-constants";

type Props = { profile: ReferenceProfile };

export function ReferenceProfileSummary({ profile }: Props) {
  const l = profile.lighting;
  return (
    <div className="glass-card p-5">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h2 className="section-title">效果摘要</h2>
        {profile.summary_source === "llm" && (
          <span className="rounded-full bg-violet-500/15 px-2 py-0.5 text-[10px] font-medium text-violet-300 ring-1 ring-violet-500/30">
            AI 润色
          </span>
        )}
      </div>
      <p className="text-base leading-relaxed text-zinc-100">{profile.target_look_summary}</p>
      <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
        <div className="flex gap-2">
          <dt className="text-zinc-500">光线</dt>
          <dd className="text-zinc-300">{LIGHTING_TYPE_LABELS[l.type] ?? l.type}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="text-zinc-500">明暗</dt>
          <dd className="text-zinc-300">{l.brightness}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="text-zinc-500">反差</dt>
          <dd className="text-zinc-300">{l.contrast}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="text-zinc-500">色温倾向</dt>
          <dd className="text-zinc-300">{l.color_temp}</dd>
        </div>
      </dl>
    </div>
  );
}

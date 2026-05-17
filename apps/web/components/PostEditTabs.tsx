"use client";

import { useState } from "react";
import type { PostEdit, PostPreset } from "@/lib/types";

function PresetCard({ preset }: { preset: PostPreset }) {
  const [pathKind, setPathKind] = useState<"raw" | "jpg">("raw");
  const steps = pathKind === "raw" ? preset.raw_path : preset.jpg_path;

  return (
    <div className="rounded-xl bg-zinc-900/40 p-4 ring-1 ring-white/5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium text-zinc-200">{preset.label}</p>
        <div className="flex gap-1 rounded-lg bg-zinc-950/60 p-0.5 ring-1 ring-white/5">
          <button
            type="button"
            onClick={() => setPathKind("raw")}
            className={`rounded-md px-2.5 py-1 text-xs font-medium ${
              pathKind === "raw"
                ? "bg-amber-500 text-zinc-950"
                : "text-zinc-500 hover:text-zinc-300"
            }`}
          >
            RAW
          </button>
          <button
            type="button"
            onClick={() => setPathKind("jpg")}
            className={`rounded-md px-2.5 py-1 text-xs font-medium ${
              pathKind === "jpg"
                ? "bg-amber-500 text-zinc-950"
                : "text-zinc-500 hover:text-zinc-300"
            }`}
          >
            JPG
          </button>
        </div>
      </div>
      <ul className="mt-3 list-disc space-y-1.5 pl-4 text-sm text-zinc-400">
        {steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
    </div>
  );
}

export function PostEditTabs({ post }: { post: PostEdit }) {
  const [tab, setTab] = useState<"a" | "b" | "c">("a");
  const tabs = [
    { id: "a" as const, label: "方向" },
    { id: "b" as const, label: "Lightroom / 手机" },
    { id: "c" as const, label: "风格预设" },
  ];

  return (
    <div className="glass-card p-5">
      <h2 className="section-title mb-4">后期建议</h2>
      <p className="mb-4 text-xs text-amber-500/80">
        数值为参考，请以直方图与显示器为准微调
      </p>
      <div className="mb-4 flex gap-1 rounded-xl bg-zinc-950/50 p-1 ring-1 ring-white/5">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`flex-1 rounded-lg py-2 text-sm font-medium ${
              tab === t.id
                ? "bg-amber-500 text-zinc-950"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === "a" && (
        <ul className="space-y-2 text-sm text-zinc-300">
          {post.direction.map((line) => (
            <li key={line} className="flex gap-2">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber-500" />
              {line}
            </li>
          ))}
        </ul>
      )}
      {tab === "b" && (
        <ul className="space-y-2 text-sm">
          {post.lightroom_mobile.map((item) => (
            <li
              key={`${item.panel}-${item.item}`}
              className="flex justify-between rounded-lg bg-zinc-900/60 px-3 py-2"
            >
              <span className="text-zinc-400">
                {item.panel} · {item.item}
              </span>
              <span className="font-mono text-amber-400">{item.delta}</span>
            </li>
          ))}
        </ul>
      )}
      {tab === "c" && (
        <div className="space-y-4">
          {post.presets.map((p) => (
            <PresetCard key={p.id} preset={p} />
          ))}
        </div>
      )}
    </div>
  );
}

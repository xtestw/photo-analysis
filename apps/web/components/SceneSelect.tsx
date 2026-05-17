"use client";

import { SCENE_LABELS } from "@/lib/constants";

const SCENES = Object.entries(SCENE_LABELS).map(([id, label]) => ({ id, label }));

type Props = {
  scene: string;
  sceneSource: string;
  confidence: number;
  onChange: (scene: string) => void;
  disabled?: boolean;
};

export function SceneSelect({ scene, sceneSource, confidence, onChange, disabled }: Props) {
  return (
    <div className="glass-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="section-title">拍摄场景</p>
          <p className="mt-1 text-sm text-zinc-400">修改场景将重新生成设备建议</p>
        </div>
        <span className="rounded-full bg-zinc-800 px-3 py-1 text-xs text-zinc-400 ring-1 ring-white/10">
          来源 <span className="font-medium text-amber-400">{sceneSource.toUpperCase()}</span>
          <span className="mx-1 text-zinc-600">·</span>
          {Math.round(confidence * 100)}%
        </span>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {SCENES.map((s) => {
          const active = scene === s.id;
          return (
            <button
              key={s.id}
              type="button"
              disabled={disabled}
              onClick={() => onChange(s.id)}
              className={`rounded-xl px-4 py-2 text-sm font-medium transition-all ${
                active
                  ? "bg-amber-500 text-zinc-950 shadow-md shadow-amber-500/25"
                  : "bg-zinc-800/80 text-zinc-400 ring-1 ring-white/5 hover:bg-zinc-700 hover:text-zinc-200 disabled:opacity-50"
              }`}
            >
              {s.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

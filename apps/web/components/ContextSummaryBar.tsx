"use client";

import type { GearProfile, ShootingContext } from "@/lib/types";
import { formatShootContextSummary } from "@/lib/shoot-context-helpers";

type Props = {
  ctx: ShootingContext;
  gear?: GearProfile | null;
  onEdit?: () => void;
};

export function ContextSummaryBar({ ctx, gear, onEdit }: Props) {
  const chips = formatShootContextSummary(ctx, gear);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs text-zinc-500">将使用</span>
      {chips.map((c) => (
        <span
          key={c}
          className="rounded-full bg-zinc-800/80 px-2.5 py-1 text-xs font-medium text-zinc-200 ring-1 ring-white/10"
        >
          {c}
        </span>
      ))}
      {onEdit && (
        <button
          type="button"
          onClick={onEdit}
          className="text-xs text-amber-400 hover:text-amber-300 underline-offset-2 hover:underline"
        >
          修改
        </button>
      )}
    </div>
  );
}

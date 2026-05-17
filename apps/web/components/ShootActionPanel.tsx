"use client";

import type { GearProfile, ShootingContext } from "@/lib/types";
import { ContextSummaryBar } from "@/components/ContextSummaryBar";

type Props = {
  title: string;
  description: string;
  shootCtx: ShootingContext;
  gear: GearProfile | null;
  loading: boolean;
  hasPlan: boolean;
  showDetails: boolean;
  onToggleDetails: () => void;
  onGenerate: () => void;
  generateLabel?: string;
  regenerateLabel?: string;
  weatherPreviewLoading?: boolean;
};

export function ShootActionPanel({
  title,
  description,
  shootCtx,
  gear,
  loading,
  hasPlan,
  showDetails,
  onToggleDetails,
  onGenerate,
  generateLabel = "一键生成今日方案",
  regenerateLabel = "按当前设置重新生成",
  weatherPreviewLoading = false,
}: Props) {
  return (
    <div className="glass-card overflow-hidden ring-1 ring-amber-500/15">
      <div className="bg-gradient-to-r from-amber-500/10 to-transparent px-5 py-4">
        <p className="text-base font-semibold text-zinc-100">{title}</p>
        <p className="mt-1 text-sm text-zinc-400">
          {weatherPreviewLoading ? "正在获取今日天气…" : description}
        </p>
      </div>
      <div className="space-y-4 px-5 py-4">
        <ContextSummaryBar ctx={shootCtx} gear={gear} onEdit={onToggleDetails} />
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <button
            type="button"
            className="btn-primary hidden w-full md:inline-flex sm:w-auto sm:min-w-[200px]"
            disabled={loading}
            onClick={onGenerate}
          >
            {loading ? (
              <span className="inline-flex items-center gap-2">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-zinc-950/30 border-t-zinc-950" />
                正在计算…
              </span>
            ) : hasPlan ? (
              regenerateLabel
            ) : (
              generateLabel
            )}
          </button>
          <button type="button" className="btn-ghost text-sm" onClick={onToggleDetails}>
            {showDetails ? "收起环境设置" : "调整城市 / 时段 / 光照 / 器材"}
          </button>
        </div>
      </div>
    </div>
  );
}

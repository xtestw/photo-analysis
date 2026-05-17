"use client";

type Props = {
  step: 1 | 2;
  onStepChange: (step: 1 | 2) => void;
  step2Enabled: boolean;
  /** 参考片分析已完成，可进入步骤 ② */
  step1Complete?: boolean;
  /** 已生成过今日方案 */
  hasShootPlan?: boolean;
};

export function AnalysisStepper({
  step,
  onStepChange,
  step2Enabled,
  step1Complete = false,
  hasShootPlan = false,
}: Props) {
  const progress =
    step === 2 ? 100 : step1Complete ? 55 : step2Enabled ? 40 : 20;

  return (
    <nav className="mb-8" aria-label="分析步骤">
      <div
        className="mb-3 h-1 overflow-hidden rounded-full bg-zinc-800"
        aria-hidden
      >
        <div
          className="h-full rounded-full bg-amber-500 transition-all duration-500 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onStepChange(1)}
          className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-medium transition sm:px-4 ${
            step === 1
              ? "bg-amber-500 text-zinc-950 shadow-lg shadow-amber-500/20"
              : "bg-zinc-900/60 text-zinc-400 ring-1 ring-white/10 hover:text-zinc-200"
          }`}
        >
          <span
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
              step === 1
                ? "bg-zinc-950/20 text-zinc-950"
                : step1Complete
                  ? "bg-emerald-500/20 text-emerald-400"
                  : "bg-zinc-800 text-zinc-500"
            }`}
            aria-hidden
          >
            {step1Complete && step !== 1 ? "✓" : "1"}
          </span>
          <span className="truncate">参考片分析</span>
        </button>
        <button
          type="button"
          disabled={!step2Enabled}
          onClick={() => step2Enabled && onStepChange(2)}
          className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-medium transition sm:px-4 ${
            step === 2
              ? "bg-amber-500 text-zinc-950 shadow-lg shadow-amber-500/20"
              : "bg-zinc-900/60 text-zinc-400 ring-1 ring-white/10"
          } ${!step2Enabled ? "cursor-not-allowed opacity-40" : "hover:text-zinc-200"}`}
        >
          <span
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
              step === 2 ? "bg-zinc-950/20 text-zinc-950" : "bg-zinc-800 text-zinc-500"
            }`}
            aria-hidden
          >
            2
          </span>
          <span className="truncate">今日拍摄方案</span>
          {hasShootPlan && step !== 2 && (
            <span className="hidden rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-400 sm:inline">
              已生成
            </span>
          )}
        </button>
      </div>
    </nav>
  );
}

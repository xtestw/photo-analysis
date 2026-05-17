import type { AnalysisParams } from "@/lib/types";
import { buildParamSummary } from "@/lib/format";

export function ParamSummaryBar({ params }: { params: AnalysisParams }) {
  const summary = buildParamSummary(params);
  if (!summary) return null;
  return (
    <div className="rounded-xl bg-amber-500/10 px-4 py-3 ring-1 ring-amber-500/20">
      <p className="font-mono text-sm font-medium tracking-wide text-amber-200">{summary}</p>
    </div>
  );
}

import type { AnalysisParams } from "@/lib/types";
import { buildParamSummary } from "@/lib/format";

type Props = {
  params: AnalysisParams;
};

/** 步骤 ② 顶部：参考片机内参数一行对照 */
export function ReferenceParamsStrip({ params }: Props) {
  const summary = buildParamSummary(params);
  if (!summary) return null;
  return (
    <p className="rounded-lg bg-zinc-950/50 px-3 py-2 text-xs text-zinc-400 ring-1 ring-white/5">
      <span className="text-zinc-500">参考片参数 </span>
      <span className="font-mono text-zinc-300">{summary}</span>
    </p>
  );
}

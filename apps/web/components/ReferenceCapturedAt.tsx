import { formatReferenceCapturedAt } from "@/lib/format-captured-at";

type Props = {
  capturedAt: string | null | undefined;
};

export function ReferenceCapturedAt({ capturedAt }: Props) {
  if (!capturedAt) return null;
  return (
    <p className="text-xs text-zinc-500">
      参考片拍摄于{" "}
      <time dateTime={capturedAt.replace(" ", "T")} className="text-zinc-400">
        {formatReferenceCapturedAt(capturedAt)}
      </time>
      <span className="text-zinc-600"> · 今日方案将按当前日期与环境推算</span>
    </p>
  );
}

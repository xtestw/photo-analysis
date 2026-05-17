"use client";

type Props = {
  onContinue: () => void;
  hasPlan?: boolean;
};

/** 步骤 ① 底部引导进入今日方案 */
export function Step1NextBanner({ onContinue, hasPlan }: Props) {
  return (
    <div className="mt-8 glass-card flex flex-col gap-3 border-amber-500/25 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-sm font-medium text-zinc-100">
          {hasPlan ? "今日拍摄方案已生成" : "参考片已读懂，可以生成今日方案"}
        </p>
        <p className="mt-0.5 text-xs text-zinc-500">
          {hasPlan
            ? "点击查看或按当前环境重新生成"
            : "结合今日天气、时段与您的器材，推算接近参考片的参数"}
        </p>
      </div>
      <button type="button" className="btn-primary shrink-0" onClick={onContinue}>
        {hasPlan ? "查看今日方案 →" : "下一步：今日怎么拍 →"}
      </button>
    </div>
  );
}

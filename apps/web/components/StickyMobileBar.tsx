"use client";

type Props = {
  visible: boolean;
  primaryLabel: string;
  loading?: boolean;
  onPrimary: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
};

/** 移动端底部固定操作条，避免长页找不到主按钮 */
export function StickyMobileBar({
  visible,
  primaryLabel,
  loading,
  onPrimary,
  secondaryLabel,
  onSecondary,
}: Props) {
  if (!visible) return null;
  return (
    <div
      className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-zinc-950/95 px-4 py-3 backdrop-blur-lg md:hidden"
      style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
    >
      <div className="mx-auto flex max-w-lg gap-2">
        {secondaryLabel && onSecondary && (
          <button type="button" className="btn-ghost flex-1 text-sm" onClick={onSecondary}>
            {secondaryLabel}
          </button>
        )}
        <button
          type="button"
          className="btn-primary flex-[2] text-sm"
          disabled={loading}
          onClick={onPrimary}
        >
          {loading ? "处理中…" : primaryLabel}
        </button>
      </div>
    </div>
  );
}

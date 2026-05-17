export function SiteFooter() {
  return (
    <footer className="no-print border-t border-white/[0.06] bg-zinc-950/50">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 text-center text-xs text-zinc-600 sm:flex-row sm:justify-between sm:text-left sm:px-6">
        <p>分析记录仅在当前设备保留约 72 小时，不会用于公开展示。</p>
        <p>EXIF 优先读取 · 缺失参数由 AI 估计（开发模式为 Mock）</p>
      </div>
    </footer>
  );
}

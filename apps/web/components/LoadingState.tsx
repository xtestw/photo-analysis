export function LoadingState({ label = "分析中…" }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-24">
      <div className="relative h-12 w-12">
        <div className="absolute inset-0 rounded-full border-2 border-amber-500/20" />
        <div className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-amber-500" />
      </div>
      <p className="text-sm text-zinc-400">{label}</p>
    </div>
  );
}

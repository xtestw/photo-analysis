import Link from "next/link";

type Props = {
  backHref?: string;
  backLabel?: string;
  title?: string;
  badge?: React.ReactNode;
  trailing?: React.ReactNode;
};

export function SiteHeader({ backHref, backLabel = "返回", title, badge, trailing }: Props) {
  return (
    <header className="no-print sticky top-0 z-50 border-b border-white/[0.06] bg-zinc-950/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-4 sm:px-6">
        {backHref ? (
          <Link href={backHref} className="btn-ghost shrink-0">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            {backLabel}
          </Link>
        ) : (
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-600 text-sm font-bold text-zinc-950 shadow-glow">
              ƒ
            </span>
            <span className="hidden sm:block">
              <span className="block text-sm font-semibold tracking-tight text-zinc-100">Photo Analysis</span>
              <span className="block text-xs text-zinc-500">摄影参数实验室</span>
            </span>
          </Link>
        )}
        {title && (
          <>
            <span className="hidden h-4 w-px bg-white/10 sm:block" />
            <h1 className="truncate text-base font-semibold text-zinc-100 sm:text-lg">{title}</h1>
          </>
        )}
        <div className="ml-auto flex items-center gap-2">
          {trailing}
          {badge}
        </div>
      </div>
    </header>
  );
}

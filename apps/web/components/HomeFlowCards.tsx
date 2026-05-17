import Link from "next/link";

const CARDS = [
  {
    href: "/#upload",
    title: "有参考照片",
    desc: "上传样张 → 读懂怎么拍 → 生成今日参数",
    icon: "📷",
    primary: true,
  },
  {
    href: "/shoot/outing",
    title: "没有参考片",
    desc: "选场景与风格 → 直接拿出门拍摄建议",
    icon: "🌤",
    primary: false,
  },
] as const;

export function HomeFlowCards() {
  return (
    <div className="mb-8 grid gap-4 sm:grid-cols-2">
      {CARDS.map((c) => (
        <Link
          key={c.title}
          href={c.href}
          className={`group glass-card block p-5 transition hover:ring-amber-500/30 ${
            c.primary ? "ring-1 ring-amber-500/20" : ""
          }`}
        >
          <span className="text-2xl" aria-hidden>
            {c.icon}
          </span>
          <p className="mt-3 font-semibold text-zinc-100 group-hover:text-amber-400">
            {c.title}
          </p>
          <p className="mt-1 text-sm text-zinc-500">{c.desc}</p>
        </Link>
      ))}
      <Link
        href="/gear"
        className="glass-card block p-4 text-center text-sm text-zinc-400 transition hover:text-amber-400 sm:col-span-2"
      >
        先设置我的器材 → 建议更贴合你的机身与镜头
      </Link>
    </div>
  );
}

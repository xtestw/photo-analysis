"use client";

import Link from "next/link";
import { analysisPageUrl } from "@/lib/analysis-url";
import type { AnalysisResponse } from "@/lib/types";
import { SCENE_LABELS } from "@/lib/constants";
import { ThumbImage } from "@/components/ThumbImage";

export function HistoryList({ items }: { items: AnalysisResponse[] }) {
  if (!items.length) {
    return (
      <div className="flex flex-col items-center py-8 text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-zinc-800 text-zinc-600">
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        </div>
        <p className="text-sm text-zinc-500">暂无历史分析</p>
        <p className="mt-1 text-xs text-zinc-600">上传第一张照片开始</p>
      </div>
    );
  }
  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li key={item.id}>
          <Link
            href={
              item.has_shoot_plan
                ? analysisPageUrl(item.id, { step: 2 })
                : analysisPageUrl(item.id)
            }
            className="group flex items-center gap-3 rounded-xl p-2 ring-1 ring-transparent transition hover:bg-white/5 hover:ring-white/10"
          >
            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg ring-1 ring-white/10">
              <ThumbImage
                src={item.thumb_url}
                alt=""
                className="h-full w-full object-cover transition group-hover:scale-105"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-zinc-200 group-hover:text-amber-400">
                {SCENE_LABELS[item.scene] ?? item.scene}
              </p>
              <p className="truncate font-mono text-xs text-zinc-600">
                {item.id.slice(0, 8)}
                {item.has_shoot_plan && (
                  <span className="ml-2 rounded bg-emerald-500/15 px-1.5 py-0.5 font-sans text-[10px] text-emerald-400">
                    已出方案
                  </span>
                )}
              </p>
            </div>
            <svg
              className="h-4 w-4 shrink-0 text-zinc-600 transition group-hover:translate-x-0.5 group-hover:text-zinc-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </li>
      ))}
    </ul>
  );
}

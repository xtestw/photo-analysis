"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { UploadDropzone } from "@/components/UploadDropzone";
import { HistoryList } from "@/components/HistoryList";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ApiStatus } from "@/components/ApiStatus";
import { HomeFlowCards } from "@/components/HomeFlowCards";
import { createAnalysis, listHistory } from "@/lib/api";
import { analysisPageUrl } from "@/lib/analysis-url";
import type { AnalysisResponse } from "@/lib/types";

const FEATURES = [
  { title: "EXIF 优先", desc: "完整元数据一键读取" },
  { title: "参考片分析", desc: "先读懂照片再定今日参数" },
  { title: "后期指引", desc: "方向 + LR + 风格预设" },
];

export default function Home() {
  const router = useRouter();
  const [history, setHistory] = useState<AnalysisResponse[]>([]);

  const refreshHistory = useCallback(() => {
    listHistory().then(setHistory).catch(() => setHistory([]));
  }, []);

  useEffect(() => {
    refreshHistory();
  }, [refreshHistory]);

  useEffect(() => {
    if (typeof window === "undefined" || window.location.hash !== "#upload") return;
    const el = document.getElementById("upload");
    if (!el) return;
    const t = window.setTimeout(() => {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 100);
    return () => window.clearTimeout(t);
  }, []);

  const onUpload = useCallback(
    async (file: File) => {
      const result = await createAnalysis(file);
      router.push(analysisPageUrl(result.id));
    },
    [router]
  );

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader trailing={<ApiStatus />} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-8 sm:px-6">
        <section className="mb-10 text-center sm:mb-12 sm:text-left">
          <p className="section-title mb-3">MVP · 参数反推</p>
          <h2 className="text-balance text-3xl font-bold tracking-tight text-zinc-50 sm:text-4xl">
            读懂一张照片的
            <span className="bg-gradient-to-r from-amber-400 to-orange-500 bg-clip-text text-transparent">
              {" "}
              拍摄秘密
            </span>
          </h2>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-zinc-400">
            上传作品，反推光圈、快门、ISO 等参数，并按场景获取多档位设备的拍摄建议。
          </p>
          <ul className="mt-8 flex flex-wrap justify-center gap-3 sm:justify-start">
            {FEATURES.map((f) => (
              <li
                key={f.title}
                className="rounded-xl bg-zinc-900/60 px-4 py-2 ring-1 ring-white/10"
              >
                <span className="text-sm font-medium text-amber-400">{f.title}</span>
                <span className="mx-2 text-zinc-700">·</span>
                <span className="text-sm text-zinc-500">{f.desc}</span>
              </li>
            ))}
          </ul>
        </section>

        <HomeFlowCards />
        <div className="grid gap-8 lg:grid-cols-3">
          <section id="upload" className="scroll-mt-24 lg:col-span-2">
            <UploadDropzone onUpload={onUpload} />
            <p className="mt-4 text-center text-xs text-zinc-600 lg:text-left">
              RAW 格式即将支持 · 建议使用未压缩的相机直出 JPG
            </p>
          </section>
          <aside className="glass-card flex flex-col p-5 lg:min-h-[320px]">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="section-title">最近分析</h2>
              <button type="button" onClick={refreshHistory} className="btn-ghost text-xs">
                刷新
              </button>
            </div>
            <HistoryList items={history} />
          </aside>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

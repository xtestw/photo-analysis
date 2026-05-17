"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import { AnalysisDetailPage } from "@/components/AnalysisDetailPage";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { LoadingState } from "@/components/LoadingState";

function AnalysisQueryPage() {
  const searchParams = useSearchParams();
  const id = searchParams.get("id");

  if (!id) {
    return (
      <div className="flex min-h-screen flex-col">
        <SiteHeader backHref="/" title="分析结果" />
        <div className="mx-auto max-w-lg flex-1 px-4 py-24 text-center">
          <div className="glass-card p-8">
            <p className="text-zinc-400">缺少分析 ID，请从首页上传或打开历史记录。</p>
            <Link href="/" className="btn-primary mt-6 inline-flex">
              返回首页
            </Link>
          </div>
        </div>
        <SiteFooter />
      </div>
    );
  }

  return <AnalysisDetailPage id={id} />;
}

export default function AnalysisPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen">
          <SiteHeader backHref="/" title="分析结果" />
          <LoadingState label="加载中…" />
        </div>
      }
    >
      <AnalysisQueryPage />
    </Suspense>
  );
}

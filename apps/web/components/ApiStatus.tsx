"use client";

import { useEffect, useState } from "react";
import { checkApiHealth, getPublicConfig } from "@/lib/api";

export function ApiStatus() {
  const [online, setOnline] = useState<boolean | null>(null);
  const [llmPolish, setLlmPolish] = useState(false);

  useEffect(() => {
    checkApiHealth().then(setOnline);
    getPublicConfig().then((c) => setLlmPolish(Boolean(c?.llm_polish)));
  }, []);

  if (online === null) return null;

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {llmPolish && (
        <span className="inline-flex items-center rounded-full bg-violet-500/10 px-2.5 py-1 text-[11px] font-medium text-violet-300 ring-1 ring-violet-500/25">
          AI 润色已开启
        </span>
      )}
      <span
        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ring-1 ${
          online
            ? "bg-emerald-500/10 text-emerald-400 ring-emerald-500/20"
            : "bg-red-500/10 text-red-400 ring-red-500/20"
        }`}
      >
        <span className={`h-1.5 w-1.5 rounded-full ${online ? "bg-emerald-400" : "bg-red-400"}`} />
        {online ? "服务已连接" : "API 未连接"}
      </span>
    </div>
  );
}

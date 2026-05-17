"use client";

import { useCallback, useState } from "react";

const MAX_MB = 20;
const ACCEPT = "image/jpeg,image/png,image/heic,image/heif";

type Props = {
  onUpload: (file: File) => Promise<void>;
};

export function UploadDropzone({ onUpload }: Props) {
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleFile = useCallback(
    async (file: File) => {
      setError(null);
      if (file.size > MAX_MB * 1024 * 1024) {
        setError("图片过大，请压缩后重试（最大 20MB）");
        return;
      }
      setLoading(true);
      try {
        await onUpload(file);
      } catch (e) {
        const msg = e instanceof Error ? e.message : "上传失败";
        const hint =
          msg.includes("Failed to fetch") || msg.includes("NetworkError")
            ? "（请确认已运行 ./start.sh 或 make dev）"
            : "";
        setError(msg + hint);
      } finally {
        setLoading(false);
      }
    },
    [onUpload]
  );

  return (
    <div
      className={`group relative overflow-hidden rounded-2xl border-2 border-dashed transition-all duration-300 ${
        dragging
          ? "border-amber-400/80 bg-amber-500/10 shadow-glow"
          : "border-white/15 bg-zinc-900/40 hover:border-amber-500/30 hover:bg-zinc-900/60"
      } ${loading ? "pointer-events-none opacity-80" : ""}`}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        const f = e.dataTransfer.files[0];
        if (f) void handleFile(f);
      }}
    >
      {dragging && <div className="pointer-events-none absolute inset-0 animate-shimmer" />}
      <div className="relative flex flex-col items-center px-6 py-16 text-center sm:py-20">
        <div
          className={`mb-6 flex h-16 w-16 items-center justify-center rounded-2xl transition-colors ${
            dragging ? "bg-amber-500/20 text-amber-400" : "bg-white/5 text-zinc-500 group-hover:text-amber-500/80"
          }`}
        >
          {loading ? (
            <svg className="h-8 w-8 animate-spin text-amber-500" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
              <path
                className="opacity-90"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
              />
            </svg>
          ) : (
            <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"
              />
            </svg>
          )}
        </div>
        <p className="text-lg font-medium text-zinc-100">
          {loading ? "正在解析 EXIF 与画面…" : "拖拽照片到此处"}
        </p>
        <p className="mt-2 max-w-sm text-sm text-zinc-500">
          或点击选择文件 · JPG / PNG / HEIC · 最大 {MAX_MB}MB
        </p>
        <label className="btn-primary mt-8 cursor-pointer">
          {loading ? "分析中…" : "选择照片"}
          <input
            type="file"
            accept={ACCEPT}
            className="hidden"
            disabled={loading}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFile(f);
            }}
          />
        </label>
        {error && (
          <p className="mt-4 rounded-lg bg-red-500/10 px-4 py-2 text-sm text-red-400">{error}</p>
        )}
      </div>
    </div>
  );
}

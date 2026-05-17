"use client";

import { useRef } from "react";
import { exportGearBackup, importGearBackup } from "@/lib/gear";

type Props = {
  onImported: () => void;
};

export function GearBackupPanel({ onImported }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);

  const onExport = () => {
    const backup = exportGearBackup();
    const blob = new Blob([JSON.stringify(backup, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `photo-gear-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const onFile = async (file: File) => {
    const text = await file.text();
    const data = JSON.parse(text) as unknown;
    const mode = window.confirm("确定用备份「覆盖」当前器材？\n取消则「合并」到现有列表。")
      ? "replace"
      : "merge";
    const { count } = importGearBackup(data, mode);
    onImported();
    window.alert(`已导入 ${count} 套器材`);
  };

  return (
    <div className="glass-card space-y-3 p-4">
      <p className="text-sm font-medium text-zinc-200">备份与恢复</p>
      <p className="text-xs text-zinc-500">
        导出 JSON 可在换设备前保存；导入时可选合并或覆盖。
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-ghost text-sm ring-1 ring-white/10" onClick={onExport}>
          导出器材 JSON
        </button>
        <button
          type="button"
          className="btn-ghost text-sm ring-1 ring-white/10"
          onClick={() => fileRef.current?.click()}
        >
          导入器材 JSON
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void onFile(f).catch((err) => window.alert(String(err)));
            e.target.value = "";
          }}
        />
      </div>
    </div>
  );
}

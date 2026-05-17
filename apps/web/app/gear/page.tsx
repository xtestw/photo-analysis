"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import {
  createDefaultGear,
  deleteGearProfile,
  listGearProfiles,
  saveGearProfile,
  setActiveGearId,
  getActiveGearId,
  ensureStarterGear,
} from "@/lib/gear";
import type { GearProfile } from "@/lib/types";
import { GearBackupPanel } from "@/components/GearBackupPanel";
import {
  pullGearFromCloudIfNeeded,
  schedulePushGearToCloud,
} from "@/lib/gear-cloud-sync";

export default function GearPage() {
  const [profiles, setProfiles] = useState<GearProfile[]>([]);
  const [editing, setEditing] = useState<GearProfile | null>(null);
  const [cloudNote, setCloudNote] = useState<string | null>(null);

  const refresh = () => setProfiles(listGearProfiles());

  useEffect(() => {
    ensureStarterGear();
    refresh();
    void pullGearFromCloudIfNeeded().then((msg) => {
      if (msg) {
        setCloudNote(msg);
        refresh();
      }
      schedulePushGearToCloud();
    });
  }, []);

  const startNew = () => setEditing(createDefaultGear());

  const save = () => {
    if (!editing) return;
    saveGearProfile(editing);
    setActiveGearId(editing.id);
    setEditing(null);
    refresh();
    schedulePushGearToCloud();
  };

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader backHref="/" backLabel="首页" title="我的器材" />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8 sm:px-6">
        <p className="mb-4 text-sm text-zinc-500">
          器材默认保存在本浏览器；同一匿名会话（72 小时内）会自动同步到云端，清缓存后可在本页恢复。
          换手机或换浏览器请使用下方 JSON 导出/导入。
        </p>
        {cloudNote && (
          <p className="mb-4 rounded-lg bg-sky-500/10 px-3 py-2 text-xs text-sky-200 ring-1 ring-sky-500/20">
            {cloudNote}
          </p>
        )}
        <GearBackupPanel
          onImported={() => {
            refresh();
            schedulePushGearToCloud();
          }}
        />
        <button type="button" className="btn-primary mb-6 mt-4" onClick={startNew}>
          添加器材组合
        </button>
        <ul className="space-y-3">
          {profiles.map((p) => (
            <li
              key={p.id}
              className={`glass-card flex items-center justify-between p-4 ${
                getActiveGearId() === p.id ? "ring-1 ring-amber-500/40" : ""
              }`}
            >
              <div>
                <p className="font-medium text-zinc-100">
                  {p.body.brand} {p.body.model}
                  {getActiveGearId() === p.id && (
                    <span className="ml-2 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-normal text-amber-400">
                      当前使用
                    </span>
                  )}
                </p>
                <p className="text-sm text-zinc-500">{p.lens.name}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {getActiveGearId() !== p.id && (
                  <button
                    type="button"
                    className="btn-ghost text-xs text-amber-400"
                    onClick={() => {
                      setActiveGearId(p.id);
                      refresh();
                      schedulePushGearToCloud();
                    }}
                  >
                    设为当前
                  </button>
                )}
                <button type="button" className="btn-ghost text-xs" onClick={() => setEditing(p)}>
                  编辑
                </button>
                <button
                  type="button"
                  className="btn-ghost text-xs text-red-400"
                  onClick={() => {
                    deleteGearProfile(p.id);
                    refresh();
                    schedulePushGearToCloud();
                  }}
                >
                  删除
                </button>
              </div>
            </li>
          ))}
        </ul>
        {editing && (
          <div className="glass-card mt-8 space-y-4 p-5">
            <h2 className="section-title">编辑器材</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                className="input-select"
                placeholder="机身品牌"
                value={editing.body.brand}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    body: { ...editing.body, brand: e.target.value },
                  })
                }
              />
              <input
                className="input-select"
                placeholder="机身型号"
                value={editing.body.model}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    body: { ...editing.body, model: e.target.value },
                  })
                }
              />
              <select
                className="input-select"
                value={editing.body.sensor_format}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    body: {
                      ...editing.body,
                      sensor_format: e.target.value as GearProfile["body"]["sensor_format"],
                    },
                  })
                }
              >
                <option value="phone">手机</option>
                <option value="m43">M43</option>
                <option value="aps_c">APS-C</option>
                <option value="full_frame">全画幅</option>
                <option value="medium_format">中画幅</option>
              </select>
              <input
                className="input-select"
                placeholder="镜头名称"
                value={editing.lens.name}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    lens: { ...editing.lens, name: e.target.value },
                  })
                }
              />
              <input
                type="number"
                className="input-select"
                placeholder="焦距 mm"
                value={editing.lens.focal_length_mm}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    lens: {
                      ...editing.lens,
                      focal_length_mm: parseFloat(e.target.value) || 50,
                    },
                  })
                }
              />
              <input
                type="number"
                step="0.1"
                className="input-select"
                placeholder="最大光圈"
                value={editing.lens.max_aperture}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    lens: {
                      ...editing.lens,
                      max_aperture: parseFloat(e.target.value) || 1.8,
                    },
                  })
                }
              />
            </div>
            <div className="flex gap-3">
              <button type="button" className="btn-primary" onClick={save}>
                保存
              </button>
              <button type="button" className="btn-ghost" onClick={() => setEditing(null)}>
                取消
              </button>
            </div>
          </div>
        )}
        <p className="mt-8 text-center">
          <Link href="/shoot/outing" className="text-sm text-amber-400 hover:underline">
            出门拍摄建议 →
          </Link>
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}

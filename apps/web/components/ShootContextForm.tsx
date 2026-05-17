"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { GearProfile, ShootingContext } from "@/lib/types";
import { LIGHTING_OVERRIDES } from "@/lib/shoot-constants";
import {
  applyCityPreset,
  CITY_PRESETS,
  lightingLabel,
  timeOfDayLabel,
  toggleLightingTag,
  tryGeolocation,
} from "@/lib/shoot-context-helpers";
import {
  ensureStarterGear,
  getActiveGear,
  listGearProfiles,
  setActiveGearId,
} from "@/lib/gear";
import { TIME_OF_DAY_OPTIONS } from "@/lib/shoot-constants";
import { WeatherHint } from "@/components/WeatherHint";

type Props = {
  value: ShootingContext;
  onChange: (ctx: ShootingContext) => void;
  /** 简化展示：隐藏经纬度等高级项 */
  simple?: boolean;
  onGearChange?: () => void;
};

export function ShootContextForm({ value, onChange, simple = false, onGearChange }: Props) {
  const [gears, setGears] = useState<GearProfile[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  useEffect(() => {
    ensureStarterGear();
    setGears(listGearProfiles());
    setActiveId(getActiveGear()?.id ?? null);
  }, []);

  const onGeo = async () => {
    setGeoLoading(true);
    const next = await tryGeolocation(value);
    if (next) onChange(next);
    setGeoLoading(false);
  };

  const activeGear = gears.find((g) => g.id === activeId);

  return (
    <div className="glass-card space-y-5 p-5">
      <div>
        <h2 className="section-title">今日拍摄环境</h2>
        <p className="mt-1 text-xs text-zinc-500">
          已按当前日期与时段预填；光照未选时会根据天气自动推断
        </p>
      </div>

      <WeatherHint weather={value.weather} />

      <div className="flex flex-wrap gap-2">
        <span className="w-full text-xs text-zinc-500">快捷选城市</span>
        {CITY_PRESETS.map((city) => {
          const active = value.location.label === city.label;
          return (
            <button
              key={city.label}
              type="button"
              onClick={() => onChange(applyCityPreset(value, city))}
              className={`rounded-lg px-3 py-1.5 text-sm ${
                active
                  ? "bg-amber-500 text-zinc-950"
                  : "bg-zinc-800 text-zinc-400 ring-1 ring-white/10"
              }`}
            >
              {city.label}
            </button>
          );
        })}
        <button
          type="button"
          disabled={geoLoading}
          onClick={() => void onGeo()}
          className="rounded-lg bg-zinc-800 px-3 py-1.5 text-sm text-zinc-300 ring-1 ring-white/10 hover:bg-zinc-700"
        >
          {geoLoading ? "定位中…" : "📍 用当前位置"}
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="text-xs text-zinc-500">拍摄日期</span>
          <input
            type="date"
            className="input-select mt-1 w-full"
            value={value.date}
            onChange={(e) => onChange({ ...value, date: e.target.value })}
          />
        </label>
        <label className="block">
          <span className="text-xs text-zinc-500">时段（当前：{timeOfDayLabel(value.time_of_day)}）</span>
          <select
            className="input-select mt-1 w-full"
            value={value.time_of_day}
            onChange={(e) => onChange({ ...value, time_of_day: e.target.value })}
          >
            {TIME_OF_DAY_OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {!simple && (
        <button
          type="button"
          className="text-xs text-amber-500/90 hover:text-amber-400"
          onClick={() => setShowAdvanced((v) => !v)}
        >
          {showAdvanced ? "收起高级选项" : "展开经纬度等高级选项"}
        </button>
      )}

      {(showAdvanced || !simple) && (
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block sm:col-span-3">
            <span className="text-xs text-zinc-500">地点备注</span>
            <input
              className="input-select mt-1 w-full"
              placeholder="如：外滩、公园"
              value={value.location.label ?? ""}
              onChange={(e) =>
                onChange({
                  ...value,
                  location: { ...value.location, label: e.target.value },
                })
              }
            />
          </label>
          <label className="block">
            <span className="text-xs text-zinc-500">纬度</span>
            <input
              type="number"
              step="0.01"
              className="input-select mt-1 w-full"
              value={value.location.lat}
              onChange={(e) =>
                onChange({
                  ...value,
                  location: {
                    ...value.location,
                    lat: parseFloat(e.target.value) || 0,
                  },
                })
              }
            />
          </label>
          <label className="block sm:col-span-2">
            <span className="text-xs text-zinc-500">经度</span>
            <input
              type="number"
              step="0.01"
              className="input-select mt-1 w-full"
              value={value.location.lon}
              onChange={(e) =>
                onChange({
                  ...value,
                  location: {
                    ...value.location,
                    lon: parseFloat(e.target.value) || 0,
                  },
                })
              }
            />
          </label>
        </div>
      )}

      <div>
        <p className="mb-2 text-xs text-zinc-500">
          光照（可不选，服务端将按天气自动补全）
        </p>
        <div className="flex flex-wrap gap-2">
          {LIGHTING_OVERRIDES.map((o) => {
            const on = value.lighting_override.includes(o.id);
            return (
              <button
                key={o.id}
                type="button"
                onClick={() => onChange(toggleLightingTag(value, o.id))}
                className={`rounded-lg px-3 py-1.5 text-sm ${
                  on
                    ? "bg-amber-500 text-zinc-950"
                    : "bg-zinc-800 text-zinc-400 ring-1 ring-white/10"
                }`}
              >
                {o.label}
              </button>
            );
          })}
        </div>
        {value.lighting_override.length > 0 && (
          <p className="mt-2 text-xs text-zinc-600">
            已选：{value.lighting_override.map(lightingLabel).join("、")}
          </p>
        )}
      </div>

      <div className="rounded-xl bg-zinc-950/50 p-4 ring-1 ring-white/5">
        <p className="text-xs text-zinc-500 mb-2">当前器材</p>
        {activeGear ? (
          <>
            <p className="text-sm font-medium text-zinc-200">
              {activeGear.body.brand} {activeGear.body.model} · {activeGear.lens.name}
            </p>
            <select
              className="input-select mt-3 w-full"
              value={activeId ?? ""}
              onChange={(e) => {
                setActiveId(e.target.value);
                setActiveGearId(e.target.value);
                onGearChange?.();
              }}
            >
              {gears.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.body.brand} {g.body.model} + {g.lens.name}
                </option>
              ))}
            </select>
          </>
        ) : (
          <p className="text-sm text-zinc-400">
            <Link href="/gear" className="text-amber-400 hover:underline">
              添加器材
            </Link>
          </p>
        )}
        <p className="mt-2 text-[11px] text-zinc-600">
          首次使用已自动添加「通用全画幅」示例，可在器材页修改
        </p>
      </div>
    </div>
  );
}

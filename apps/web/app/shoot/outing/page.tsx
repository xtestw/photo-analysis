"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ShootContextForm } from "@/components/ShootContextForm";
import { ShootPlanCard } from "@/components/ShootPlanCard";
import { PostEditTabs } from "@/components/PostEditTabs";
import { SceneSelect } from "@/components/SceneSelect";
import { ShootActionPanel } from "@/components/ShootActionPanel";
import { StickyMobileBar } from "@/components/StickyMobileBar";
import { CopyShootPlanButton } from "@/components/CopyShootPlanButton";
import { PrintPlanButton } from "@/components/PrintPlanButton";
import { createOutingPlan } from "@/lib/api";
import { ensureStarterGear, getActiveGear } from "@/lib/gear";
import { buildSmartShootingContext } from "@/lib/shoot-context-helpers";
import { mergeWeatherPreview } from "@/lib/merge-weather-preview";
import { useWeatherPreview } from "@/lib/use-weather-preview";
import { StyleTagSuggestions } from "@/components/StyleTagSuggestions";
import { STYLE_TAGS } from "@/lib/shoot-constants";
import { useStyleTagInference } from "@/lib/use-style-tag-inference";
import type { GearProfile, ShootPlan, StyleIntent } from "@/lib/types";

export default function OutingPage() {
  const planResultRef = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState("landscape");
  const [styleTags, setStyleTags] = useState<string[]>([]);
  const [description, setDescription] = useState("");
  const [shootCtx, setShootCtx] = useState(() => buildSmartShootingContext());
  const [activeGear, setActiveGear] = useState<GearProfile | null>(null);
  const [plan, setPlan] = useState<ShootPlan | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [weatherPreviewLoading, setWeatherPreviewLoading] = useState(false);

  const refreshGear = useCallback(() => {
    setActiveGear(getActiveGear() ?? ensureStarterGear());
  }, []);

  useEffect(() => {
    ensureStarterGear();
    refreshGear();
  }, [refreshGear]);

  useEffect(() => {
    setStyleTags([]);
  }, [scene]);

  useWeatherPreview({
    enabled: true,
    ctx: shootCtx,
    onUpdate: (next) => setShootCtx((prev) => mergeWeatherPreview(prev, next)),
    onLoading: setWeatherPreviewLoading,
  });

  const tags = STYLE_TAGS[scene] ?? STYLE_TAGS.general ?? [];
  const { suggestedTags, loading: inferLoading, llmAvailable } = useStyleTagInference({
    scene,
    description,
  });

  const toggleTag = (id: string) => {
    setStyleTags((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    );
  };

  const scrollToPlan = () => {
    requestAnimationFrame(() => {
      planResultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const onSubmit = async () => {
    const gear = ensureStarterGear();
    refreshGear();
    setError(null);
    setLoading(true);
    try {
      const style_intent: StyleIntent = { scene, style_tags: styleTags, description };
      const result = await createOutingPlan({
        style_intent,
        shooting_context: shootCtx,
        gear_profile: gear,
      });
      setPlan(result);
      setShowDetails(false);
      scrollToPlan();
    } catch (e) {
      setError(e instanceof Error ? e.message : "生成失败");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader backHref="/" backLabel="首页" title="出门拍摄建议" />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-8 pb-28 sm:px-6 md:pb-12">
        <p className="text-sm text-zinc-500">
          无需上传参考片。选好场景与风格后一键生成；城市、时段、光照已智能预填。
        </p>
        <SceneSelect
          scene={scene}
          sceneSource="user"
          confidence={1}
          onChange={setScene}
        />
        <div className="glass-card p-5">
          <p className="section-title mb-3">风格标签</p>
          <div className="flex flex-wrap gap-2">
            {tags.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => toggleTag(t.id)}
                className={`rounded-lg px-3 py-1.5 text-sm ${
                  styleTags.includes(t.id)
                    ? "bg-amber-500 text-zinc-950"
                    : "bg-zinc-800 text-zinc-400"
                } ${
                  suggestedTags.includes(t.id) && styleTags.includes(t.id)
                    ? "ring-1 ring-violet-400"
                    : ""
                }`}
              >
                {t.label}
                {suggestedTags.includes(t.id) && styleTags.includes(t.id) && (
                  <span className="ml-1 text-[10px] opacity-80">AI</span>
                )}
              </button>
            ))}
          </div>
          <textarea
            className="input-select mt-4 w-full"
            rows={2}
            placeholder="可选：描述想要的感觉…"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          {llmAvailable && (
            <StyleTagSuggestions
              scene={scene}
              suggestedTags={suggestedTags}
              selectedTags={styleTags}
              loading={inferLoading}
              onApply={setStyleTags}
            />
          )}
        </div>

        <ShootActionPanel
          title="生成出门拍摄方案"
          description="根据场景、风格与环境，给出机内参数与后期方向"
          shootCtx={shootCtx}
          gear={activeGear}
          loading={loading}
          hasPlan={Boolean(plan)}
          showDetails={showDetails}
          onToggleDetails={() => setShowDetails((v) => !v)}
          onGenerate={() => void onSubmit()}
          generateLabel="一键生成拍摄方案"
          regenerateLabel="重新生成"
          weatherPreviewLoading={weatherPreviewLoading}
        />

        {showDetails && (
          <ShootContextForm
            value={shootCtx}
            onChange={setShootCtx}
            onGearChange={refreshGear}
          />
        )}

        {error && <p className="text-center text-sm text-red-400">{error}</p>}

        {plan && (
          <div
            id="shoot-plan-result"
            ref={planResultRef}
            className="scroll-mt-24 space-y-6"
          >
            <div className="flex flex-wrap items-center justify-center gap-3">
              <p className="w-full text-center text-xs text-emerald-400/90">方案已生成</p>
              <CopyShootPlanButton plan={plan} />
              <PrintPlanButton />
            </div>
            <ShootPlanCard plan={plan} />
            <PostEditTabs post={plan.post_edit} />
          </div>
        )}

        <p className="text-center text-xs text-zinc-600">
          <Link href="/gear" className="text-amber-500 hover:underline">
            管理器材
          </Link>
        </p>
      </main>

      <StickyMobileBar
        visible
        primaryLabel={plan ? "重新生成" : "一键生成拍摄方案"}
        loading={loading}
        onPrimary={() => void onSubmit()}
        secondaryLabel={showDetails ? "收起" : "环境"}
        onSecondary={() => setShowDetails((v) => !v)}
      />

      <SiteFooter />
    </div>
  );
}

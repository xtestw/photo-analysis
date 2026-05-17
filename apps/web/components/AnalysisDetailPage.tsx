"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ParamCard } from "@/components/ParamCard";
import { SceneSelect } from "@/components/SceneSelect";
import { DeviceTierTabs } from "@/components/DeviceTierTabs";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { LoadingState } from "@/components/LoadingState";
import { ParamSummaryBar } from "@/components/ParamSummaryBar";
import { CameraInfo } from "@/components/CameraInfo";
import { CopyLinkButton } from "@/components/CopyLinkButton";
import { ThumbImage } from "@/components/ThumbImage";
import { AnalysisStepper } from "@/components/AnalysisStepper";
import { ReferenceProfileSummary } from "@/components/ReferenceProfileSummary";
import { ShootContextForm } from "@/components/ShootContextForm";
import { ShootPlanCard } from "@/components/ShootPlanCard";
import { PostEditTabs } from "@/components/PostEditTabs";
import { ShootActionPanel } from "@/components/ShootActionPanel";
import { StickyMobileBar } from "@/components/StickyMobileBar";
import { Step1NextBanner } from "@/components/Step1NextBanner";
import { ReferenceCapturedAt } from "@/components/ReferenceCapturedAt";
import { ReferenceParamsStrip } from "@/components/ReferenceParamsStrip";
import { CopyShootPlanButton } from "@/components/CopyShootPlanButton";
import { applySavedShootState } from "@/lib/apply-saved-shoot-state";
import { mergeWeatherPreview } from "@/lib/merge-weather-preview";
import { useWeatherPreview } from "@/lib/use-weather-preview";
import { PlanCompareTable } from "@/components/PlanCompareTable";
import { PrintPlanButton } from "@/components/PrintPlanButton";
import {
  createShootPlan,
  getAnalysis,
  getShootPlan,
  patchScene,
} from "@/lib/api";
import { ensureStarterGear, getActiveGear } from "@/lib/gear";
import { buildSmartShootingContext } from "@/lib/shoot-context-helpers";
import { SCENE_LABELS } from "@/lib/constants";
import type { AnalysisResponse, GearProfile, ShootPlan, ShootingContext } from "@/lib/types";

export function AnalysisDetailPage({ id }: { id: string }) {
  const searchParams = useSearchParams();
  const planResultRef = useRef<HTMLDivElement>(null);
  const [data, setData] = useState<AnalysisResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [patching, setPatching] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [shootCtx, setShootCtx] = useState<ShootingContext>(() => buildSmartShootingContext());
  const [activeGear, setActiveGear] = useState<GearProfile | null>(null);
  const [plan, setPlan] = useState<ShootPlan | null>(null);
  const [planLoading, setPlanLoading] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [weatherPreviewLoading, setWeatherPreviewLoading] = useState(false);
  const [sceneNote, setSceneNote] = useState<string | null>(null);

  const refreshGear = useCallback(() => {
    setActiveGear(getActiveGear() ?? ensureStarterGear());
  }, []);

  const load = useCallback(() => {
    getAnalysis(id)
      .then((d) => {
        setData(d);
        applySavedShootState(d, setShootCtx, setActiveGear);
        const wantStep2 =
          searchParams.get("step") === "2" || Boolean(d.has_shoot_plan);
        if (d.reference_profile && wantStep2) {
          if (d.has_shoot_plan) {
            getShootPlan(id)
              .then((p) => {
                setPlan(p);
                setStep(2);
              })
              .catch(() => setPlan(null));
          } else if (searchParams.get("step") === "2") {
            setStep(2);
          }
        }
      })
      .catch((e) => setError(e instanceof Error ? e.message : "加载失败"));
  }, [id, searchParams]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (step === 2) {
      ensureStarterGear();
      setShootCtx((prev) => buildSmartShootingContext(prev));
      refreshGear();
    }
  }, [step, refreshGear]);

  const step2Enabled = Boolean(data?.reference_profile && data?.status === "completed");

  useWeatherPreview({
    enabled: step === 2 && step2Enabled,
    ctx: shootCtx,
    onUpdate: (next) => setShootCtx((prev) => mergeWeatherPreview(prev, next)),
    onLoading: setWeatherPreviewLoading,
  });

  const scrollToPlan = () => {
    requestAnimationFrame(() => {
      planResultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const onSceneChange = async (scene: string) => {
    setPatching(true);
    try {
      const updated = await patchScene(id, scene);
      setData(updated);
      if (plan) {
        const refreshed = await getShootPlan(id);
        setPlan(refreshed);
        setSceneNote("场景已更新，拍摄方案已按新场景重算");
      }
    } finally {
      setPatching(false);
    }
  };

  const runGeneratePlan = async () => {
    const gear = ensureStarterGear();
    refreshGear();
    setPlanError(null);
    setPlanLoading(true);
    try {
      const result = await createShootPlan(id, shootCtx, gear);
      setPlan(result);
      const refreshed = await getAnalysis(id);
      setData(refreshed);
      applySavedShootState(refreshed, setShootCtx, setActiveGear);
      setShowDetails(false);
      scrollToPlan();
    } catch (e) {
      setPlanError(e instanceof Error ? e.message : "生成失败");
    } finally {
      setPlanLoading(false);
    }
  };

  if (error) {
    return (
      <div className="flex min-h-screen flex-col">
        <SiteHeader backHref="/" />
        <div className="mx-auto max-w-lg flex-1 px-4 py-24 text-center">
          <div className="glass-card p-8">
            <p className="text-red-400">{error}</p>
            <Link href="/" className="btn-primary mt-6 inline-flex">
              返回首页
            </Link>
          </div>
        </div>
        <SiteFooter />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen">
        <SiteHeader backHref="/" title="分析结果" />
        <LoadingState label="加载分析结果…" />
      </div>
    );
  }

  const refProfile = data.reference_profile;
  const stickyPad = step === 2 || (step === 1 && step2Enabled);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader
        backHref="/"
        title={SCENE_LABELS[data.scene] ?? data.scene}
        badge={
          <div className="flex items-center gap-2">
            {data.partial && (
              <span className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-medium text-amber-400 ring-1 ring-amber-500/30">
                含 AI 估计
              </span>
            )}
            <CopyLinkButton />
          </div>
        }
      />
      <main
        className={`mx-auto w-full max-w-6xl flex-1 px-4 pt-6 sm:px-6 ${stickyPad ? "pb-28 md:pb-12" : ""}`}
      >
        <AnalysisStepper
          step={step}
          onStepChange={setStep}
          step2Enabled={step2Enabled}
          step1Complete={step2Enabled}
          hasShootPlan={Boolean(plan) || Boolean(data.has_shoot_plan)}
        />

        {step === 1 && (
          <>
            <div className="mb-6">
              <ParamSummaryBar params={data.params} />
            </div>
            {refProfile && (
              <div className="mb-6 space-y-2">
                <ReferenceProfileSummary profile={refProfile} />
                <ReferenceCapturedAt capturedAt={data.reference_captured_at} />
              </div>
            )}
            <div className="grid gap-8 lg:grid-cols-5">
              <div className="space-y-4 lg:col-span-2">
                <div className="glass-card overflow-hidden">
                  <div className="relative aspect-[4/3] bg-zinc-950">
                    <ThumbImage
                      src={data.thumb_url}
                      alt="分析照片"
                      className="h-full w-full object-contain"
                    />
                  </div>
                </div>
                <CameraInfo params={data.params} />
              </div>
              <div
                className={`space-y-6 lg:col-span-3 ${patching ? "pointer-events-none opacity-60" : ""}`}
              >
                <SceneSelect
                  scene={data.scene}
                  sceneSource={data.scene_source}
                  confidence={data.scene_confidence}
                  onChange={onSceneChange}
                  disabled={patching}
                />
                <section>
                  <h2 className="section-title mb-4">拍摄参数</h2>
                  <ParamCard params={data.params} />
                </section>
                <section className="glass-card p-5">
                  <h2 className="section-title mb-3">参数解读</h2>
                  <p className="text-sm leading-relaxed text-zinc-300">{data.interpretation}</p>
                </section>
                <details className="glass-card group p-5">
                  <summary className="section-title cursor-pointer list-none marker:content-none [&::-webkit-details-marker]:hidden">
                    <span className="flex items-center justify-between gap-2">
                      场景化建议（通用档位）
                      <span className="text-xs font-normal text-zinc-500 group-open:hidden">
                        展开
                      </span>
                      <span className="hidden text-xs font-normal text-zinc-500 group-open:inline">
                        收起
                      </span>
                    </span>
                  </summary>
                  <div className="mt-4 border-t border-white/5 pt-4">
                    <DeviceTierTabs suggestions={data.suggestions} />
                  </div>
                </details>
              </div>
            </div>
            {sceneNote && step === 1 && (
              <p className="mb-4 rounded-lg bg-emerald-500/10 px-3 py-2 text-center text-xs text-emerald-300 ring-1 ring-emerald-500/20">
                {sceneNote}
              </p>
            )}
            {step2Enabled && (
              <Step1NextBanner
                hasPlan={Boolean(plan) || Boolean(data.has_shoot_plan)}
                onContinue={() => setStep(2)}
              />
            )}
          </>
        )}

        {step === 2 && step2Enabled && refProfile && (
          <div className="space-y-6">
            <div className="glass-card space-y-2 border-amber-500/20 p-4">
              <p className="text-sm font-medium text-zinc-100">参考片效果目标</p>
              <p className="text-sm text-zinc-400">{refProfile.target_look_summary}</p>
              <ReferenceCapturedAt capturedAt={data.reference_captured_at} />
              <ReferenceParamsStrip params={refProfile.params} />
            </div>

            <ShootActionPanel
              title="生成今日拍摄方案"
              description="结合参考片目标、今日环境与您器材，推算机内参数与后期方向"
              shootCtx={shootCtx}
              gear={activeGear}
              loading={planLoading}
              hasPlan={Boolean(plan)}
              showDetails={showDetails}
              weatherPreviewLoading={weatherPreviewLoading}
              onToggleDetails={() => setShowDetails((v) => !v)}
              onGenerate={() => void runGeneratePlan()}
            />

            {showDetails && (
              <ShootContextForm
                value={shootCtx}
                onChange={setShootCtx}
                onGearChange={refreshGear}
              />
            )}

            {planError && <p className="text-center text-sm text-red-400">{planError}</p>}

            {plan && (
              <div
                id="shoot-plan-result"
                ref={planResultRef}
                className="scroll-mt-24 space-y-6"
              >
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <p className="w-full text-center text-xs text-emerald-400/90">
                    方案已生成，可向下查看详情
                  </p>
                  <CopyShootPlanButton plan={plan} />
                  <PrintPlanButton />
                </div>
                <PlanCompareTable referenceParams={refProfile.params} plan={plan} />
                <ShootPlanCard plan={plan} />
                <PostEditTabs post={plan.post_edit} />
                <div className="flex justify-center pb-4">
                  <button type="button" className="btn-ghost text-sm" onClick={() => setStep(1)}>
                    返回查看参考片分析
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      <StickyMobileBar
        visible={step === 1 && step2Enabled}
        primaryLabel="下一步：今日怎么拍"
        onPrimary={() => setStep(2)}
      />
      <StickyMobileBar
        visible={step === 2 && step2Enabled}
        primaryLabel={plan ? "重新生成" : "一键生成今日方案"}
        loading={planLoading}
        onPrimary={() => void runGeneratePlan()}
        secondaryLabel={showDetails ? "收起" : "环境"}
        onSecondary={() => setShowDetails((v) => !v)}
      />

      <SiteFooter />
    </div>
  );
}

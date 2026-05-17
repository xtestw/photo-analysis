import { getSessionId, setSessionId } from "./session";
import type {
  AnalysisResponse,
  GearProfile,
  ShootPlan,
  ShootingContext,
  StyleIntent,
} from "./types";

export type GearSyncResponse = {
  profiles: GearProfile[];
  active_gear_id: string | null;
  synced_at?: string | null;
};

/** 默认走同源 /api 代理，避免开发时 CORS 与端口不一致 */
const API = (process.env.NEXT_PUBLIC_API_URL ?? "/api").replace(/\/$/, "");

export function parseApiError(body: unknown, fallback: string, status?: number): string {
  if (status === 429) return "今日分析或生成次数已达上限，请明天再试";
  if (!body || typeof body !== "object") return fallback;
  const detail = (body as { detail?: unknown }).detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail[0]?.msg) return String(detail[0].msg);
  return fallback;
}

function headers(): HeadersInit {
  return { "X-Session-Id": getSessionId() };
}

function applySessionHeader(res: Response) {
  const sid = res.headers.get("X-Session-Id");
  if (sid) setSessionId(sid);
}

export type PublicConfig = {
  llm_polish: boolean;
  weather_adapter: string;
  vision_adapter: string;
  gear_cloud_sync?: boolean;
};

export async function getPublicConfig(): Promise<PublicConfig | null> {
  try {
    const res = await fetch(`${API}/v1/config`, { cache: "no-store" });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export async function checkApiHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${API}/v1/health`, { cache: "no-store" });
    return res.ok;
  } catch {
    return false;
  }
}

export async function createAnalysis(file: File): Promise<AnalysisResponse> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(`${API}/v1/analyses`, {
    method: "POST",
    headers: headers(),
    body: form,
  });
  applySessionHeader(res);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(parseApiError(err, `上传失败 (${res.status})`, res.status));
  }
  return res.json();
}

export async function getAnalysis(id: string): Promise<AnalysisResponse> {
  const res = await fetch(`${API}/v1/analyses/${id}`, {
    headers: headers(),
    cache: "no-store",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(parseApiError(err, "记录不存在或已过期"));
  }
  return res.json();
}

export async function patchScene(id: string, scene: string): Promise<AnalysisResponse> {
  const res = await fetch(`${API}/v1/analyses/${id}/scene`, {
    method: "PATCH",
    headers: { ...headers(), "Content-Type": "application/json" },
    body: JSON.stringify({ scene }),
  });
  if (!res.ok) throw new Error("更新场景失败");
  return res.json();
}

export async function createShootPlan(
  analysisId: string,
  shooting_context: ShootingContext,
  gear_profile: GearProfile
): Promise<ShootPlan> {
  const res = await fetch(`${API}/v1/analyses/${analysisId}/shoot-plan`, {
    method: "POST",
    headers: { ...headers(), "Content-Type": "application/json" },
    body: JSON.stringify({ shooting_context, gear_profile }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(parseApiError(err, "生成拍摄方案失败", res.status));
  }
  return res.json();
}

export async function getShootPlan(analysisId: string): Promise<ShootPlan | null> {
  const res = await fetch(`${API}/v1/analyses/${analysisId}/shoot-plan`, {
    headers: headers(),
    cache: "no-store",
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("获取拍摄方案失败");
  return res.json();
}

export async function createOutingPlan(body: {
  style_intent: StyleIntent;
  shooting_context: ShootingContext;
  gear_profile: GearProfile;
}): Promise<ShootPlan> {
  const res = await fetch(`${API}/v1/shoot-plans/outing`, {
    method: "POST",
    headers: { ...headers(), "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(parseApiError(err, "生成出门方案失败", res.status));
  }
  return res.json();
}

export type InferStyleTagsResult = {
  style_tags: string[];
  llm_available: boolean;
};

export async function inferStyleTags(
  scene: string,
  description: string
): Promise<InferStyleTagsResult> {
  const res = await fetch(`${API}/v1/style-intent/infer-tags`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ scene, description }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(parseApiError(err, "风格标签推断失败", res.status));
  }
  return res.json();
}

export async function previewShootContext(
  shooting_context: ShootingContext
): Promise<ShootingContext> {
  const res = await fetch(`${API}/v1/shoot-context/preview`, {
    method: "POST",
    headers: { ...headers(), "Content-Type": "application/json" },
    body: JSON.stringify(shooting_context),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(parseApiError(err, "天气预检失败", res.status));
  }
  return res.json();
}

export async function getSessionGear(): Promise<GearSyncResponse | null> {
  try {
    const res = await fetch(`${API}/v1/sessions/me/gear`, {
      headers: headers(),
      cache: "no-store",
    });
    if (res.status === 404) return null;
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export async function syncSessionGear(
  profiles: GearProfile[],
  active_gear_id: string | null
): Promise<GearSyncResponse> {
  const res = await fetch(`${API}/v1/sessions/me/gear`, {
    method: "PUT",
    headers: { ...headers(), "Content-Type": "application/json" },
    body: JSON.stringify({ profiles, active_gear_id }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(parseApiError(err, "器材同步失败", res.status));
  }
  return res.json();
}

export async function listHistory(): Promise<AnalysisResponse[]> {
  const res = await fetch(`${API}/v1/sessions/me/analyses?limit=10`, {
    headers: headers(),
    cache: "no-store",
  });
  if (!res.ok) return [];
  return res.json();
}

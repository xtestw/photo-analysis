import type { GearProfile } from "./types";

const PROFILES_KEY = "photo_gear_profiles";
const ACTIVE_KEY = "photo_active_gear";

function readProfiles(): GearProfile[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(PROFILES_KEY);
    return raw ? (JSON.parse(raw) as GearProfile[]) : [];
  } catch {
    return [];
  }
}

function writeProfiles(profiles: GearProfile[]) {
  localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles));
}

export function listGearProfiles(): GearProfile[] {
  return readProfiles();
}

export function saveGearProfile(profile: GearProfile): void {
  const profiles = readProfiles();
  const idx = profiles.findIndex((p) => p.id === profile.id);
  if (idx >= 0) profiles[idx] = profile;
  else profiles.push(profile);
  writeProfiles(profiles);
}

export function deleteGearProfile(id: string): void {
  writeProfiles(readProfiles().filter((p) => p.id !== id));
  if (getActiveGearId() === id) localStorage.removeItem(ACTIVE_KEY);
}

export function getActiveGearId(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(ACTIVE_KEY);
}

export function setActiveGearId(id: string): void {
  localStorage.setItem(ACTIVE_KEY, id);
}

export function getActiveGear(): GearProfile | null {
  const id = getActiveGearId();
  if (!id) return null;
  return readProfiles().find((p) => p.id === id) ?? null;
}

/** 无器材时创建并选中一套通用全画幅示例，降低首次使用门槛 */
export function ensureStarterGear(): GearProfile {
  const existing = getActiveGear();
  if (existing) return existing;
  const profiles = readProfiles();
  if (profiles.length > 0) {
    setActiveGearId(profiles[0].id);
    return profiles[0];
  }
  const starter: GearProfile = {
    id: crypto.randomUUID(),
    body: {
      brand: "通用",
      model: "全画幅机身",
      sensor_format: "full_frame",
      iso_performance: "good",
    },
    lens: {
      name: "50mm f/1.8",
      focal_length_mm: 50,
      max_aperture: 1.8,
      zoom: false,
    },
  };
  saveGearProfile(starter);
  setActiveGearId(starter.id);
  return starter;
}

/** 将服务端保存的器材档案同步到本机并设为当前选中 */
export function syncSavedGearToLocal(gear: GearProfile): GearProfile {
  const profiles = readProfiles();
  const found = profiles.find((p) => p.id === gear.id);
  if (found) {
    setActiveGearId(found.id);
    return found;
  }
  saveGearProfile(gear);
  setActiveGearId(gear.id);
  return gear;
}

export type GearBackup = {
  version: 1;
  exported_at: string;
  profiles: GearProfile[];
  active_gear_id: string | null;
};

export function exportGearBackup(): GearBackup {
  return {
    version: 1,
    exported_at: new Date().toISOString(),
    profiles: readProfiles(),
    active_gear_id: getActiveGearId(),
  };
}

export function importGearBackup(
  data: unknown,
  mode: "merge" | "replace" = "merge"
): { count: number } {
  const backup = data as GearBackup;
  if (!backup?.profiles || !Array.isArray(backup.profiles)) {
    throw new Error("无效的器材备份文件");
  }
  const incoming = backup.profiles as GearProfile[];
  if (mode === "replace") {
    writeProfiles(incoming);
    if (backup.active_gear_id && incoming.some((p) => p.id === backup.active_gear_id)) {
      setActiveGearId(backup.active_gear_id);
    } else if (incoming[0]) {
      setActiveGearId(incoming[0].id);
    }
    return { count: incoming.length };
  }
  const existing = readProfiles();
  const byId = new Map(existing.map((p) => [p.id, p]));
  for (const p of incoming) {
    byId.set(p.id, p);
  }
  const merged = Array.from(byId.values());
  writeProfiles(merged);
  if (backup.active_gear_id && byId.has(backup.active_gear_id)) {
    setActiveGearId(backup.active_gear_id);
  }
  return { count: incoming.length };
}

export function createDefaultGear(): GearProfile {
  return {
    id: crypto.randomUUID(),
    body: {
      brand: "",
      model: "",
      sensor_format: "full_frame",
      iso_performance: "normal",
    },
    lens: {
      name: "50mm",
      focal_length_mm: 50,
      max_aperture: 1.8,
      zoom: false,
    },
  };
}

import { getSessionGear, syncSessionGear } from "./api";
import { exportGearBackup, importGearBackup, listGearProfiles } from "./gear";

let pushTimer: ReturnType<typeof setTimeout> | null = null;

function isOnlyStarterGear(): boolean {
  const profiles = listGearProfiles();
  return (
    profiles.length === 1 &&
    profiles[0].body.brand === "通用" &&
    profiles[0].body.model === "全画幅机身"
  );
}

/** 进入器材页时：本地几乎为空则从会话云端拉取 */
export async function pullGearFromCloudIfNeeded(): Promise<string | null> {
  const remote = await getSessionGear();
  if (!remote?.profiles?.length) return null;
  const local = listGearProfiles();
  if (local.length > 0 && !isOnlyStarterGear()) return null;
  importGearBackup(
    {
      version: 1,
      exported_at: new Date().toISOString(),
      profiles: remote.profiles,
      active_gear_id: remote.active_gear_id ?? null,
    },
    "replace"
  );
  return `已从云端恢复 ${remote.profiles.length} 套器材（与会话同步，72 小时内有效）`;
}

/** 防抖上传到会话云端 */
export function schedulePushGearToCloud(): void {
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => {
    pushTimer = null;
    const backup = exportGearBackup();
    void syncSessionGear(backup.profiles, backup.active_gear_id).catch(() => {
      /* 离线时忽略 */
    });
  }, 800);
}

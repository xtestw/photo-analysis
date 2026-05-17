import type { AnalysisResponse, GearProfile, ShootingContext } from "./types";
import { syncSavedGearToLocal } from "./gear";

export function applySavedShootState(
  data: AnalysisResponse,
  setShootCtx: (ctx: ShootingContext) => void,
  setActiveGear: (gear: GearProfile | null) => void
): void {
  if (data.saved_shooting_context) {
    setShootCtx(data.saved_shooting_context);
  }
  if (data.saved_gear_profile) {
    setActiveGear(syncSavedGearToLocal(data.saved_gear_profile));
  }
}

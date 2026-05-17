import { PARAM_LABELS } from "./constants";
import type { ShootPlan } from "./types";

function formatSettingValue(key: string, value: number | string, unit?: string | null): string {
  if (key === "shutter_speed" && typeof value === "number") {
    return value >= 1 ? `${value}s` : `1/${Math.round(1 / value)}s`;
  }
  if (key === "aperture" && typeof value === "number") return `f/${value}`;
  if (unit) return `${value} ${unit}`;
  return String(value);
}

/** 纯文本方案，便于复制到备忘录 / 微信 */
export function formatShootPlanAsText(plan: ShootPlan): string {
  const lines: string[] = ["【今日拍摄方案】", "", "■ 机内设置"];
  for (const s of plan.camera_settings) {
    const label = PARAM_LABELS[s.key] ?? s.key;
    const val = formatSettingValue(s.key, s.value, s.unit);
    let line = `· ${label}：${val}`;
    if (s.vs_reference?.reference != null) {
      line += `（参考 ${formatSettingValue(s.key, Number(s.vs_reference.reference), s.unit)}）`;
    }
    lines.push(line);
    if (s.reason) lines.push(`  ${s.reason}`);
  }
  if (plan.warnings.length > 0) {
    lines.push("", "■ 注意");
    plan.warnings.forEach((w) => lines.push(`· ${w}`));
  }
  if (plan.post_edit.direction.length > 0) {
    lines.push("", "■ 后期方向");
    plan.post_edit.direction.forEach((d) => lines.push(`· ${d}`));
  }
  lines.push("", "— 数值仅供参考，以直方图与显示器为准");
  return lines.join("\n");
}

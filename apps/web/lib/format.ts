import type { AnalysisParams, ParamField } from "./types";

export function formatParamValue(key: string, field: ParamField): string {
  const v = field.value;
  if (v == null) return "—";
  if (key === "aperture") return `f/${v}`;
  if (key === "shutter_speed" && typeof v === "number") {
    if (v >= 1) return `${v}s`;
    return `1/${Math.round(1 / v)}s`;
  }
  if (field.unit) return `${v} ${field.unit}`;
  return String(v);
}

export function buildParamSummary(params: AnalysisParams): string | null {
  const parts: string[] = [];
  if (params.aperture?.value != null) parts.push(formatParamValue("aperture", params.aperture));
  if (params.shutter_speed?.value != null)
    parts.push(formatParamValue("shutter_speed", params.shutter_speed));
  if (params.iso?.value != null) parts.push(`ISO ${params.iso.value}`);
  if (params.focal_length_35mm?.value != null)
    parts.push(`${params.focal_length_35mm.value}mm`);
  else if (params.focal_length?.value != null)
    parts.push(`${params.focal_length.value}mm`);
  return parts.length ? parts.join(" · ") : null;
}

export function countReadableParams(params: AnalysisParams): number {
  return Object.values(params).filter((p) => p != null && p.value != null).length;
}

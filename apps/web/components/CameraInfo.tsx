import type { AnalysisParams } from "@/lib/types";

export function CameraInfo({ params }: { params: AnalysisParams }) {
  const make = params.camera_make?.value;
  const model = params.camera_model?.value;
  const lens = params.lens_model?.value;
  if (!make && !model && !lens) return null;

  const parts = [make, model].filter(Boolean).join(" ");
  return (
    <div className="glass-card px-4 py-3">
      <p className="section-title mb-1">拍摄设备</p>
      {parts && <p className="text-sm font-medium text-zinc-200">{parts}</p>}
      {lens && <p className="mt-0.5 text-xs text-zinc-500">{String(lens)}</p>}
    </div>
  );
}

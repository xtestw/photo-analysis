/** 将 API 返回的 EXIF 时间格式化为中文展示 */
export function formatReferenceCapturedAt(isoLocal: string): string {
  const normalized = isoLocal.replace(" ", "T");
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return isoLocal;
  return d.toLocaleString("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

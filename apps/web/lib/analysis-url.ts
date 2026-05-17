/** 分析详情页 URL（静态 COS 托管友好：单页 /analyses + query） */
export function analysisPageUrl(
  id: string,
  opts?: { step?: 1 | 2 }
): string {
  const q = new URLSearchParams({ id });
  if (opts?.step === 2) q.set("step", "2");
  const qs = q.toString();
  return qs ? `/analyses/?${qs}` : "/analyses/";
}

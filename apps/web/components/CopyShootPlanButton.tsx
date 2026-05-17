"use client";

import { useState } from "react";
import type { ShootPlan } from "@/lib/types";
import { formatShootPlanAsText } from "@/lib/format-shoot-plan";

type Props = {
  plan: ShootPlan;
  className?: string;
};

export function CopyShootPlanButton({ plan, className = "btn-ghost text-sm" }: Props) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(formatShootPlanAsText(plan));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  return (
    <button type="button" onClick={() => void copy()} className={className}>
      {copied ? "已复制方案" : "复制方案文本"}
    </button>
  );
}

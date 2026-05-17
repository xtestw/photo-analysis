"use client";

type Props = {
  targetId?: string;
  className?: string;
};

export function PrintPlanButton({
  targetId = "shoot-plan-result",
  className = "btn-ghost text-sm",
}: Props) {
  const onPrint = () => {
    const el = document.getElementById(targetId);
    if (!el) {
      window.print();
      return;
    }
    window.print();
  };

  return (
    <button type="button" className={className} onClick={onPrint}>
      打印方案
    </button>
  );
}

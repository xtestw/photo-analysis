"use client";

import { STYLE_TAGS } from "@/lib/shoot-constants";

type Props = {
  scene: string;
  suggestedTags: string[];
  selectedTags: string[];
  loading: boolean;
  onApply: (tagIds: string[]) => void;
};

export function StyleTagSuggestions({
  scene,
  suggestedTags,
  selectedTags,
  loading,
  onApply,
}: Props) {
  const labels = STYLE_TAGS[scene] ?? STYLE_TAGS.general ?? [];
  const labelById = Object.fromEntries(labels.map((t) => [t.id, t.label]));

  const pending = suggestedTags.filter((id) => !selectedTags.includes(id));
  if (!loading && pending.length === 0) return null;

  return (
    <div className="mt-3 rounded-lg bg-violet-500/10 px-3 py-2 ring-1 ring-violet-500/20">
      <p className="text-xs text-violet-200/90">
        {loading ? "AI 正在理解你的描述…" : "AI 建议补充这些风格标签"}
      </p>
      {!loading && pending.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {pending.map((id) => (
            <span
              key={id}
              className="rounded-lg bg-violet-500/20 px-2.5 py-1 text-xs text-violet-100"
            >
              {labelById[id] ?? id}
            </span>
          ))}
          <button
            type="button"
            className="rounded-lg bg-violet-500 px-2.5 py-1 text-xs font-medium text-white hover:bg-violet-400"
            onClick={() => onApply([...selectedTags, ...pending])}
          >
            采纳建议
          </button>
        </div>
      )}
    </div>
  );
}

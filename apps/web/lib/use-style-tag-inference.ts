import { useEffect, useRef, useState } from "react";
import { getPublicConfig, inferStyleTags } from "./api";

type Options = {
  scene: string;
  description: string;
  enabled?: boolean;
};

export function useStyleTagInference({ scene, description, enabled = true }: Options) {
  const [suggestedTags, setSuggestedTags] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [llmAvailable, setLlmAvailable] = useState(false);
  const reqId = useRef(0);

  useEffect(() => {
    let cancelled = false;
    void getPublicConfig().then((c) => {
      if (!cancelled) setLlmAvailable(Boolean(c?.llm_polish));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!enabled || !llmAvailable) {
      setSuggestedTags([]);
      setLoading(false);
      return;
    }
    const text = description.trim();
    if (text.length < 2) {
      setSuggestedTags([]);
      setLoading(false);
      return;
    }

    const id = ++reqId.current;
    setLoading(true);
    const timer = setTimeout(() => {
      void inferStyleTags(scene, text)
        .then((res) => {
          if (reqId.current !== id) return;
          setSuggestedTags(res.style_tags);
        })
        .catch(() => {
          if (reqId.current !== id) return;
          setSuggestedTags([]);
        })
        .finally(() => {
          if (reqId.current === id) setLoading(false);
        });
    }, 650);

    return () => clearTimeout(timer);
  }, [scene, description, enabled, llmAvailable]);

  return { suggestedTags, loading, llmAvailable };
}

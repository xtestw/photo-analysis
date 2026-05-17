from __future__ import annotations

import base64
import logging

import httpx

from app.config import settings

logger = logging.getLogger(__name__)


def llm_polish_available() -> bool:
    return settings.llm_polish_enabled and bool(settings.vision_api_key.strip())


async def chat_completion(
    *,
    prompt: str,
    thumb_bytes: bytes | None = None,
    max_tokens: int = 400,
) -> str:
    if not llm_polish_available():
        raise RuntimeError("LLM polish is not configured")
    api_url = settings.vision_api_url.rstrip("/")
    content: list[dict] = [{"type": "text", "text": prompt}]
    if thumb_bytes:
        b64 = base64.standard_b64encode(thumb_bytes).decode()
        content.append(
            {
                "type": "image_url",
                "image_url": {"url": f"data:image/jpeg;base64,{b64}"},
            }
        )
    payload = {
        "model": settings.vision_model,
        "messages": [{"role": "user", "content": content}],
        "max_tokens": max_tokens,
    }
    headers = {"Content-Type": "application/json"}
    if settings.vision_api_key:
        headers["Authorization"] = f"Bearer {settings.vision_api_key}"
    url = f"{api_url}/chat/completions"
    async with httpx.AsyncClient(timeout=settings.vision_timeout_seconds) as client:
        resp = await client.post(url, headers=headers, json=payload)
        resp.raise_for_status()
        data = resp.json()
    return data["choices"][0]["message"]["content"].strip()

import base64
import json
import logging
import re

import httpx

from app.config import settings
from app.services.vision.base import ParamEstimate, ScenePrediction, VisionAdapter

logger = logging.getLogger(__name__)

VALID_SCENES = frozenset(
    {"portrait", "landscape", "night", "street", "macro", "sports", "food", "general"}
)

SCENE_PROMPT = """分析这张照片的拍摄场景，只返回 JSON：
{"scene":"portrait|landscape|night|street|macro|sports|food|general","confidence":0.0-1.0}"""

PARAM_PROMPT_TEMPLATE = """根据照片估计缺失的拍摄参数，只返回 JSON：
{"aperture":f值或null,"shutter_speed":秒数或null,"iso":数值或null,"confidence":0.0-1.0}
缺失项需要估计: {missing}"""


def _extract_json(text: str) -> dict:
    text = text.strip()
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        match = re.search(r"\{[^{}]*\}", text, re.DOTALL)
        if match:
            return json.loads(match.group())
        raise


class HttpVisionAdapter(VisionAdapter):
    def __init__(
        self,
        api_url: str | None = None,
        api_key: str | None = None,
        model: str | None = None,
        timeout: float | None = None,
    ):
        self.api_url = (api_url or settings.vision_api_url).rstrip("/")
        self.api_key = api_key or settings.vision_api_key
        self.model = model or settings.vision_model
        self.timeout = timeout or settings.vision_timeout_seconds

    def _headers(self) -> dict[str, str]:
        headers = {"Content-Type": "application/json"}
        if self.api_key:
            headers["Authorization"] = f"Bearer {self.api_key}"
        return headers

    async def _vision_request(self, thumb_bytes: bytes, prompt: str) -> str:
        b64 = base64.standard_b64encode(thumb_bytes).decode()
        payload = {
            "model": self.model,
            "messages": [
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": prompt},
                        {
                            "type": "image_url",
                            "image_url": {"url": f"data:image/jpeg;base64,{b64}"},
                        },
                    ],
                }
            ],
            "max_tokens": 300,
        }
        url = f"{self.api_url}/chat/completions"
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            resp = await client.post(url, headers=self._headers(), json=payload)
            resp.raise_for_status()
            data = resp.json()
        return data["choices"][0]["message"]["content"]

    async def classify_scene(self, thumb_bytes: bytes) -> ScenePrediction:
        try:
            content = await self._vision_request(thumb_bytes, SCENE_PROMPT)
            parsed = _extract_json(content)
            scene = parsed.get("scene", "general")
            if scene not in VALID_SCENES:
                scene = "general"
            confidence = float(parsed.get("confidence", 0.6))
            return ScenePrediction(scene=scene, confidence=min(max(confidence, 0.0), 1.0))
        except Exception as e:
            logger.warning("vision scene classification failed: %s", e)
            return ScenePrediction(scene="general", confidence=0.5)

    async def estimate_params(self, thumb_bytes: bytes, missing: list[str]) -> ParamEstimate:
        if not missing:
            return ParamEstimate(confidence=1.0)
        try:
            prompt = PARAM_PROMPT_TEMPLATE.format(missing=", ".join(missing))
            content = await self._vision_request(thumb_bytes, prompt)
            parsed = _extract_json(content)
            confidence = float(parsed.get("confidence", 0.65))
            return ParamEstimate(
                aperture=float(parsed["aperture"]) if parsed.get("aperture") is not None else None,
                shutter_speed=float(parsed["shutter_speed"])
                if parsed.get("shutter_speed") is not None
                else None,
                iso=float(parsed["iso"]) if parsed.get("iso") is not None else None,
                confidence=min(max(confidence, 0.0), 1.0),
            )
        except Exception as e:
            logger.warning("vision param estimation failed: %s", e)
            return ParamEstimate(
                aperture=2.8 if "aperture" in missing else None,
                shutter_speed=0.008 if "shutter_speed" in missing else None,
                iso=400.0 if "iso" in missing else None,
                confidence=0.5,
            )

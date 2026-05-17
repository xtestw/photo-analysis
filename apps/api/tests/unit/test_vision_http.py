import json
from unittest.mock import AsyncMock, patch

import pytest

from app.services.vision.http_adapter import HttpVisionAdapter


@pytest.mark.asyncio
async def test_classify_scene_parses_json():
    adapter = HttpVisionAdapter(
        api_url="https://api.example.com/v1",
        api_key="test-key",
        model="test-model",
    )
    mock_content = json.dumps({"scene": "portrait", "confidence": 0.88})

    with patch.object(adapter, "_vision_request", AsyncMock(return_value=mock_content)):
        result = await adapter.classify_scene(b"fake-image")

    assert result.scene == "portrait"
    assert result.confidence == 0.88


@pytest.mark.asyncio
async def test_estimate_params_parses_json():
    adapter = HttpVisionAdapter(
        api_url="https://api.example.com/v1",
        api_key="test-key",
    )
    mock_content = json.dumps(
        {"aperture": 2.8, "shutter_speed": 0.008, "iso": 400, "confidence": 0.7}
    )

    with patch.object(adapter, "_vision_request", AsyncMock(return_value=mock_content)):
        result = await adapter.estimate_params(b"fake", ["aperture", "iso"])

    assert result.aperture == 2.8
    assert result.iso == 400.0

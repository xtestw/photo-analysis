from app.services.vision.factory import create_vision_adapter
from app.services.vision.http_adapter import HttpVisionAdapter
from app.services.vision.mock import MockVisionAdapter


def test_factory_mock_by_default(monkeypatch):
    monkeypatch.setenv("VISION_ADAPTER", "mock")
    from app.config import Settings

    monkeypatch.setattr("app.services.vision.factory.settings", Settings())
    assert isinstance(create_vision_adapter(), MockVisionAdapter)


def test_factory_http_without_key_falls_back_to_mock(monkeypatch):
    monkeypatch.setenv("VISION_ADAPTER", "http")
    monkeypatch.setenv("VISION_API_KEY", "")
    from app.config import Settings

    monkeypatch.setattr("app.services.vision.factory.settings", Settings())
    assert isinstance(create_vision_adapter(), MockVisionAdapter)


def test_factory_http_with_key(monkeypatch):
    monkeypatch.setenv("VISION_ADAPTER", "http")
    monkeypatch.setenv("VISION_API_KEY", "sk-test")
    from app.config import Settings

    monkeypatch.setattr("app.services.vision.factory.settings", Settings())
    assert isinstance(create_vision_adapter(), HttpVisionAdapter)

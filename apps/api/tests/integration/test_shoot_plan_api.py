import uuid
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.models.db import Base, engine

FIXTURE = Path(__file__).resolve().parents[4] / "fixtures" / "images" / "with_exif.jpg"

GEAR = {
    "id": "test-gear",
    "body": {
        "brand": "Sony",
        "model": "A7",
        "sensor_format": "full_frame",
        "iso_performance": "good",
    },
    "lens": {"name": "50/1.8", "focal_length_mm": 50, "max_aperture": 1.8, "zoom": False},
}

SHOOT_CTX = {
    "date": "2026-05-16",
    "time_of_day": "afternoon",
    "location": {"lat": 31.23, "lon": 121.47, "label": "上海"},
    "lighting_override": [],
}


def test_preview_shoot_context(client: TestClient):
    resp = client.post("/v1/shoot-context/preview", json=SHOOT_CTX)
    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert body.get("lighting_override")
    assert body.get("weather") is not None


def test_infer_style_tags_without_llm(client: TestClient):
    resp = client.post(
        "/v1/style-intent/infer-tags",
        json={"scene": "portrait", "description": "想要奶油肤色"},
    )
    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert body["style_tags"] == []
    assert body["llm_available"] is False


def test_shoot_plan_auto_lighting_from_weather(client: TestClient):
    session_id = str(uuid.uuid4())
    with open(FIXTURE, "rb") as f:
        created = client.post(
            "/v1/analyses",
            files={"file": ("with_exif.jpg", f, "image/jpeg")},
            headers={"X-Session-Id": session_id},
        )
    aid = created.json()["id"]
    resp = client.post(
        f"/v1/analyses/{aid}/shoot-plan",
        json={"shooting_context": SHOOT_CTX, "gear_profile": GEAR},
        headers={"X-Session-Id": session_id},
    )
    assert resp.status_code == 200, resp.text
    assert resp.json()["camera_settings"]


@pytest.fixture(autouse=True)
def setup_db():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


@pytest.fixture
def client():
    return TestClient(app)


def test_create_shoot_plan_after_analysis(client: TestClient):
    session_id = str(uuid.uuid4())
    with open(FIXTURE, "rb") as f:
        created = client.post(
            "/v1/analyses",
            files={"file": ("with_exif.jpg", f, "image/jpeg")},
            headers={"X-Session-Id": session_id},
        )
    assert created.status_code == 201
    aid = created.json()["id"]
    assert created.json().get("reference_profile") is not None

    resp = client.post(
        f"/v1/analyses/{aid}/shoot-plan",
        json={"shooting_context": SHOOT_CTX, "gear_profile": GEAR},
        headers={"X-Session-Id": session_id},
    )
    assert resp.status_code == 200, resp.text
    data = resp.json()
    assert data["camera_settings"]
    assert data["post_edit"]["direction"]

    get_resp = client.get(f"/v1/analyses/{aid}/shoot-plan")
    assert get_resp.status_code == 200


def test_outing_plan(client: TestClient):
    resp = client.post(
        "/v1/shoot-plans/outing",
        json={
            "style_intent": {"scene": "landscape", "style_tags": ["vivid"], "description": ""},
            "shooting_context": SHOOT_CTX,
            "gear_profile": GEAR,
        },
    )
    assert resp.status_code == 200, resp.text
    assert resp.json()["camera_settings"]

import uuid
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.models.db import Base, engine

FIXTURE = Path(__file__).resolve().parents[4] / "fixtures" / "images" / "with_exif.jpg"


@pytest.fixture(autouse=True)
def setup_db():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


@pytest.fixture
def client():
    return TestClient(app)


def test_create_and_get_analysis(client: TestClient):
    assert FIXTURE.exists(), "Run scripts/generate_fixture.py"
    session_id = str(uuid.uuid4())
    with open(FIXTURE, "rb") as f:
        resp = client.post(
            "/v1/analyses",
            files={"file": ("with_exif.jpg", f, "image/jpeg")},
            headers={"X-Session-Id": session_id},
        )
    assert resp.status_code == 201, resp.text
    data = resp.json()
    assert data["scene"] == "portrait"
    assert data["params"]["iso"]["source"] == "exif"
    assert len(data["suggestions"]) == 5
    assert resp.headers.get("X-Session-Id") == session_id

    get_resp = client.get(f"/v1/analyses/{data['id']}", headers={"X-Session-Id": session_id})
    assert get_resp.status_code == 200


def test_patch_scene_recalculates_suggestions(client: TestClient):
    session_id = str(uuid.uuid4())
    with open(FIXTURE, "rb") as f:
        created = client.post(
            "/v1/analyses",
            files={"file": ("with_exif.jpg", f, "image/jpeg")},
            headers={"X-Session-Id": session_id},
        ).json()

    patched = client.patch(
        f"/v1/analyses/{created['id']}/scene",
        json={"scene": "landscape"},
        headers={"X-Session-Id": session_id},
    )
    assert patched.status_code == 200
    body = patched.json()
    assert body["scene"] == "landscape"
    assert body["scene_source"] == "user"
    tips = " ".join(body["suggestions"][0]["tips"])
    assert "风光" in tips or "景深" in tips

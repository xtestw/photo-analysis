import uuid
from datetime import datetime, timedelta

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.models.db import Base, SessionLocal, engine
from app.models.session import Session

GEAR = {
    "id": "gear-1",
    "body": {
        "brand": "Sony",
        "model": "A7 IV",
        "sensor_format": "full_frame",
        "iso_performance": "good",
    },
    "lens": {"name": "50/1.8", "focal_length_mm": 50, "max_aperture": 1.8, "zoom": False},
}


@pytest.fixture(autouse=True)
def setup_db():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


@pytest.fixture
def client():
    return TestClient(app)


def test_put_creates_session_when_missing(client: TestClient):
    session_id = str(uuid.uuid4())
    headers = {"X-Session-Id": session_id}
    put = client.put(
        "/v1/sessions/me/gear",
        json={"profiles": [GEAR], "active_gear_id": "gear-1"},
        headers=headers,
    )
    assert put.status_code == 200, put.text
    got = client.get("/v1/sessions/me/gear", headers=headers)
    assert got.status_code == 200
    assert got.json()["profiles"][0]["body"]["model"] == "A7 IV"


def test_put_and_get_session_gear(client: TestClient):
    session_id = str(uuid.uuid4())
    headers = {"X-Session-Id": session_id}
    db = SessionLocal()
    row = Session(
        id=uuid.UUID(session_id),
        expires_at=datetime.utcnow() + timedelta(hours=72),
    )
    db.add(row)
    db.commit()
    db.close()

    put = client.put(
        "/v1/sessions/me/gear",
        json={"profiles": [GEAR], "active_gear_id": "gear-1"},
        headers=headers,
    )
    assert put.status_code == 200, put.text
    got = client.get("/v1/sessions/me/gear", headers=headers)
    assert got.status_code == 200
    assert got.json()["profiles"][0]["body"]["model"] == "A7 IV"

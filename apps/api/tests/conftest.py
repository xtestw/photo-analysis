import os
from pathlib import Path

import pytest


@pytest.fixture
def fixture_image_path():
    return Path(__file__).resolve().parents[4] / "fixtures" / "images" / "with_exif.jpg"


def pytest_configure(config):
    os.environ["DATABASE_URL"] = "sqlite+pysqlite:///:memory:"

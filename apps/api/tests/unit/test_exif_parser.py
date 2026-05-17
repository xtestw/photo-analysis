from pathlib import Path

from app.services.exif.parser import parse_exif

FIXTURE = Path(__file__).resolve().parents[4] / "fixtures" / "images" / "with_exif.jpg"


def test_parse_exif_extracts_iso_aperture_shutter():
    assert FIXTURE.exists(), "Run scripts/generate_fixture.py first"
    result = parse_exif(FIXTURE.read_bytes())
    assert result.params.iso is not None
    assert result.params.iso.source.value == "exif"
    assert result.params.iso.confidence == 1.0
    assert result.params.aperture is not None

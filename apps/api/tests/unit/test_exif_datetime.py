from app.services.exif.datetime import captured_at_from_exif_raw, parse_exif_datetime_string


def test_parse_exif_datetime_string_colon_format():
    dt = parse_exif_datetime_string("2024:06:01 14:30:00")
    assert dt is not None
    assert dt.year == 2024 and dt.month == 6 and dt.hour == 14


def test_captured_at_from_exif_raw_prefers_iso():
    raw = {"has_exif": True, "captured_at_iso": "2024-06-01 14:30:00"}
    assert captured_at_from_exif_raw(raw) == "2024-06-01 14:30:00"


def test_captured_at_from_exif_ifd():
    raw = {
        "has_exif": True,
        "exif_ifd": {"DateTimeOriginal": "2023:12:25 08:00:00"},
    }
    assert captured_at_from_exif_raw(raw) == "2023-12-25 08:00:00"

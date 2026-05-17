"""从 EXIF 原始字典解析拍摄时间（展示用）。"""

from __future__ import annotations

from datetime import datetime


def _decode_exif_str(value) -> str | None:
    if value is None:
        return None
    if isinstance(value, bytes):
        return value.decode("utf-8", errors="ignore").strip()
    return str(value).strip()


def parse_exif_datetime_string(raw: str) -> datetime | None:
    """EXIF 常见格式：``2024:01:15 12:30:00``"""
    text = raw.strip()
    for fmt in ("%Y:%m:%d %H:%M:%S", "%Y-%m-%d %H:%M:%S"):
        try:
            return datetime.strptime(text, fmt)
        except ValueError:
            continue
    return None


def captured_at_from_exif_raw(exif_raw: dict | None) -> str | None:
    """返回 ISO 8601 本地时间字符串（无时区），供前端格式化。"""
    if not exif_raw or not exif_raw.get("has_exif"):
        return None
    if iso := exif_raw.get("captured_at_iso"):
        return str(iso)
    exif_ifd = exif_raw.get("exif_ifd") or {}
    for key in ("DateTimeOriginal", "DateTimeDigitized", "DateTime"):
        raw = _decode_exif_str(exif_ifd.get(key))
        if not raw:
            continue
        dt = parse_exif_datetime_string(raw)
        if dt:
            return dt.isoformat(sep=" ", timespec="seconds")
    return None

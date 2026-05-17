import io
from dataclasses import dataclass
from fractions import Fraction

import piexif

from app.schemas.param import AnalysisParams, ParamField, ParamSource
from app.services.exif.datetime import parse_exif_datetime_string


@dataclass
class ExifParseResult:
    params: AnalysisParams
    exif_raw: dict
    scene_hints: dict


def _rat_to_float(r) -> float:
    if isinstance(r, tuple) and len(r) == 2:
        return float(Fraction(r[0], r[1])) if r[1] else 0.0
    return float(r)


def _tag_name(tag) -> str:
    try:
        return piexif.TAGS["Exif"][tag]["name"]
    except Exception:
        return str(tag)


def extract_scene_hints(exif_dict: dict) -> dict:
    hints: dict = {}
    if not exif_dict.get("has_exif"):
        return hints
    exif_ifd = exif_dict.get("exif_ifd", {})
    if "SceneCaptureType" in exif_ifd:
        sct = exif_ifd["SceneCaptureType"]
        mapping = {0: "Standard", 1: "Landscape", 2: "Portrait", 3: "Night"}
        hints["scene_capture_type"] = mapping.get(int(sct), str(sct))
    if "Flash" in exif_ifd:
        flash = exif_ifd["Flash"]
        hints["flash_fired"] = bool(flash & 1) if isinstance(flash, int) else False
    if "ISOSpeedRatings" in exif_ifd:
        hints["iso"] = float(exif_ifd["ISOSpeedRatings"])
    if "ExposureTime" in exif_ifd:
        hints["shutter_speed"] = float(exif_ifd["ExposureTime"])
    return hints


def parse_exif(image_bytes: bytes) -> ExifParseResult:
    params = AnalysisParams()
    exif_raw: dict = {"has_exif": False}
    try:
        exif_dict = piexif.load(image_bytes)
        exif_raw["has_exif"] = True
    except Exception:
        return ExifParseResult(params=params, exif_raw=exif_raw, scene_hints={})

    exif_ifd = exif_dict.get("Exif", {})
    photo_ifd = exif_dict.get("0th", {})
    readable_exif: dict = {}

    if piexif.ExifIFD.FNumber in exif_ifd:
        fnum = _rat_to_float(exif_ifd[piexif.ExifIFD.FNumber])
        params.aperture = ParamField(value=round(fnum, 1), unit="f", source=ParamSource.exif, confidence=1.0)
        readable_exif["FNumber"] = fnum
    if piexif.ExifIFD.ISOSpeedRatings in exif_ifd:
        iso = float(exif_ifd[piexif.ExifIFD.ISOSpeedRatings])
        params.iso = ParamField(value=iso, unit="iso", source=ParamSource.exif, confidence=1.0)
        readable_exif["ISOSpeedRatings"] = iso
    if piexif.ExifIFD.ExposureTime in exif_ifd:
        sec = _rat_to_float(exif_ifd[piexif.ExifIFD.ExposureTime])
        params.shutter_speed = ParamField(value=sec, unit="s", source=ParamSource.exif, confidence=1.0)
        readable_exif["ExposureTime"] = sec
    if piexif.ExifIFD.FocalLengthIn35mmFilm in exif_ifd:
        fl = float(exif_ifd[piexif.ExifIFD.FocalLengthIn35mmFilm])
        params.focal_length_35mm = ParamField(value=fl, unit="mm", source=ParamSource.exif, confidence=1.0)
        readable_exif["FocalLengthIn35mmFilm"] = fl
    elif piexif.ExifIFD.FocalLength in exif_ifd:
        fl = _rat_to_float(exif_ifd[piexif.ExifIFD.FocalLength])
        params.focal_length = ParamField(value=fl, unit="mm", source=ParamSource.exif, confidence=1.0)
        readable_exif["FocalLength"] = fl
    if piexif.ExifIFD.SceneCaptureType in exif_ifd:
        readable_exif["SceneCaptureType"] = exif_ifd[piexif.ExifIFD.SceneCaptureType]
    if piexif.ExifIFD.Flash in exif_ifd:
        readable_exif["Flash"] = exif_ifd[piexif.ExifIFD.Flash]

    for tag, key in (
        (piexif.ExifIFD.DateTimeOriginal, "DateTimeOriginal"),
        (piexif.ExifIFD.DateTimeDigitized, "DateTimeDigitized"),
    ):
        if tag in exif_ifd:
            raw = exif_ifd[tag]
            if isinstance(raw, bytes):
                raw = raw.decode("utf-8", errors="ignore")
            readable_exif[key] = raw
    if piexif.ImageIFD.DateTime in photo_ifd:
        raw = photo_ifd[piexif.ImageIFD.DateTime]
        if isinstance(raw, bytes):
            raw = raw.decode("utf-8", errors="ignore")
        readable_exif["DateTime"] = raw

    if piexif.ImageIFD.Make in photo_ifd:
        make = photo_ifd[piexif.ImageIFD.Make]
        if isinstance(make, bytes):
            make = make.decode("utf-8", errors="ignore")
        params.camera_make = ParamField(value=make, source=ParamSource.exif, confidence=1.0)
    if piexif.ImageIFD.Model in photo_ifd:
        model = photo_ifd[piexif.ImageIFD.Model]
        if isinstance(model, bytes):
            model = model.decode("utf-8", errors="ignore")
        params.camera_model = ParamField(value=model, source=ParamSource.exif, confidence=1.0)

    exif_raw["exif_ifd"] = readable_exif
    for key in ("DateTimeOriginal", "DateTimeDigitized", "DateTime"):
        raw = readable_exif.get(key)
        if isinstance(raw, str):
            dt = parse_exif_datetime_string(raw)
            if dt:
                exif_raw["captured_at_iso"] = dt.isoformat(sep=" ", timespec="seconds")
                break
    hints = extract_scene_hints(exif_raw)
    return ExifParseResult(params=params, exif_raw=exif_raw, scene_hints=hints)

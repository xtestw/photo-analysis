import io
from pathlib import Path

from PIL import Image

try:
    import pillow_heif

    pillow_heif.register_heif_opener()
except ImportError:
    pass

ALLOWED_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/heic": ".heic",
    "image/heif": ".heif",
}

MAGIC_TYPES = (
    (b"\xff\xd8\xff", "image/jpeg"),
    (b"\x89PNG\r\n\x1a\n", "image/png"),
)


class PreprocessError(Exception):
    def __init__(self, message: str, status_code: int = 415):
        self.message = message
        self.status_code = status_code
        super().__init__(message)


def sniff_content_type(data: bytes, filename: str | None = None) -> str | None:
    for magic, mime in MAGIC_TYPES:
        if data.startswith(magic):
            return mime
    if len(data) >= 12 and data[4:8] in (b"heic", b"heix", b"hevc", b"heif", b"mif1"):
        return "image/heic"
    if filename:
        ext = Path(filename).suffix.lower()
        if ext in (".jpg", ".jpeg"):
            return "image/jpeg"
        if ext == ".png":
            return "image/png"
        if ext in (".heic", ".heif"):
            return "image/heic"
    return None


def resolve_content_type(
    content_type: str | None, data: bytes, filename: str | None = None
) -> str | None:
    if content_type in ALLOWED_TYPES:
        return content_type
    if content_type in (None, "application/octet-stream"):
        return sniff_content_type(data, filename)
    return content_type


def validate_upload(
    content_type: str | None,
    size: int,
    max_mb: int,
    data: bytes | None = None,
    filename: str | None = None,
) -> str:
    if size > max_mb * 1024 * 1024:
        raise PreprocessError("图片过大，请压缩后重试", 413)
    resolved = resolve_content_type(content_type, data or b"", filename)
    if resolved not in ALLOWED_TYPES:
        raise PreprocessError("暂支持 JPG / PNG / HEIC", 415)
    return resolved


def make_thumbnail(image_bytes: bytes, max_side: int = 1024) -> bytes:
    try:
        img = Image.open(io.BytesIO(image_bytes))
        img = img.convert("RGB")
    except Exception as e:
        raise PreprocessError(
            "无法解析图片，请确认格式为 JPG/PNG/HEIC（HEIC 需安装 pillow-heif）", 415
        ) from e
    img.thumbnail((max_side, max_side))
    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=85)
    return buf.getvalue()

"""Generate fixtures/images/with_exif.jpg for tests."""
from pathlib import Path

import piexif
from PIL import Image

OUT = Path(__file__).resolve().parents[1] / "fixtures" / "images" / "with_exif.jpg"


def main():
    OUT.parent.mkdir(parents=True, exist_ok=True)
    img = Image.new("RGB", (640, 480), color=(120, 80, 60))
    exif_dict = {
        "0th": {
            piexif.ImageIFD.Make: b"TestCam",
            piexif.ImageIFD.Model: b"Model X",
        },
        "Exif": {
            piexif.ExifIFD.FNumber: (28, 10),
            piexif.ExifIFD.ExposureTime: (1, 200),
            piexif.ExifIFD.ISOSpeedRatings: 400,
            piexif.ExifIFD.FocalLengthIn35mmFilm: 85,
            piexif.ExifIFD.SceneCaptureType: 2,
            piexif.ExifIFD.DateTimeOriginal: b"2024:06:15 14:30:00",
        },
    }
    exif_bytes = piexif.dump(exif_dict)
    img.save(OUT, "JPEG", exif=exif_bytes)
    print(f"Wrote {OUT}")


if __name__ == "__main__":
    main()

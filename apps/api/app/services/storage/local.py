from pathlib import Path

from app.services.storage.base import StorageBackend


class LocalStorage(StorageBackend):
    def __init__(self, base_path: str, public_base_url: str):
        self.base = Path(base_path)
        self.base.mkdir(parents=True, exist_ok=True)
        self.public_base_url = public_base_url.rstrip("/")

    def _path(self, key: str) -> Path:
        path = self.base / key
        path.parent.mkdir(parents=True, exist_ok=True)
        return path

    def put(self, key: str, data: bytes, content_type: str) -> str:
        path = self._path(key)
        path.write_bytes(data)
        return key

    def delete(self, key: str) -> None:
        path = self.base / key
        if path.exists():
            path.unlink()

    def signed_url(self, key: str, expires: int = 3600) -> str:
        return f"{self.public_base_url}/{key}"

from pydantic import BaseModel


class VsReference(BaseModel):
    reference: float | None = None
    delta_note: str = ""


class CameraSetting(BaseModel):
    key: str
    value: float | str
    unit: str | None = None
    reason: str
    vs_reference: VsReference | None = None
    clamped: bool = False


class LrMobileItem(BaseModel):
    panel: str
    item: str
    delta: str
    note: str = "近似值"


class PostPreset(BaseModel):
    id: str
    label: str
    raw_path: list[str]
    jpg_path: list[str]


class PostEdit(BaseModel):
    direction: list[str]
    lightroom_mobile: list[LrMobileItem]
    presets: list[PostPreset]


class ShootPlan(BaseModel):
    camera_settings: list[CameraSetting]
    warnings: list[str]
    post_edit: PostEdit

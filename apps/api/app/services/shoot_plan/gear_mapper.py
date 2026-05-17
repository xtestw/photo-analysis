from __future__ import annotations

import math

from app.schemas.shoot_context import GearProfile
from app.schemas.shoot_plan import CameraSetting, VsReference


def solve_exposure(
    target_ev: float,
    gear: GearProfile,
    min_shutter: float,
    ref_aperture: float | None,
    ref_shutter: float | None,
    ref_iso: float | None,
) -> tuple[list[CameraSetting], list[str]]:
    warnings: list[str] = []
    max_ap = gear.lens.max_aperture
    iso_cap = 6400 if gear.body.iso_performance == "good" else 3200
    if gear.body.iso_performance == "poor":
        iso_cap = 1600

    aperture = ref_aperture if ref_aperture and ref_aperture >= max_ap else max_ap
    if ref_aperture and ref_aperture < max_ap:
        aperture = ref_aperture
    aperture = min(max(aperture, max_ap), 16.0)

    iso = ref_iso if ref_iso else 400.0
    iso = min(max(iso, 100.0), float(iso_cap))

    shutter = (aperture**2) / (2**target_ev * (iso / 100.0))
    shutter = max(shutter, min_shutter)
    clamped = False

    if shutter > 30:
        shutter = 30.0
        warnings.append("快门已达上限 30s，建议使用三脚架")
        clamped = True

    if shutter < min_shutter:
        shutter = min_shutter
        iso_needed = (aperture**2) / (2**target_ev * shutter) * 100.0
        if iso_needed > iso_cap:
            iso = float(iso_cap)
            warnings.append(
                f"光线不足，ISO 已提至 {int(iso)}；快门 {1/shutter:.0f}s 仍偏慢，建议三脚架或补光"
            )
            clamped = True
        else:
            iso = min(iso_needed, float(iso_cap))

    if 1 / shutter < 125 and gear.body.sensor_format != "phone":
        warnings.append(
            f"快门约 1/{int(1/shutter)}s 低于手持安全线，建议提高 ISO 或开启防抖"
        )

    settings: list[CameraSetting] = []

    def vs_ref(key: str, ref_val: float | None, new_val: float, unit: str) -> CameraSetting:
        note = ""
        if ref_val is not None and abs(ref_val - new_val) > 0.01:
            note = f"参考 {ref_val:g}{unit}"
        reason_parts = []
        if note:
            reason_parts.append(note)
        return CameraSetting(
            key=key,
            value=round(new_val, 2) if isinstance(new_val, float) else new_val,
            unit=unit,
            reason="；".join(reason_parts) if reason_parts else "按今日环境与器材映射",
            vs_reference=VsReference(reference=ref_val, delta_note=note) if ref_val else None,
            clamped=clamped,
        )

    settings.append(
        CameraSetting(
            key="aperture",
            value=round(aperture, 1),
            unit="f",
            reason=_aperture_reason(ref_aperture, aperture, max_ap),
            vs_reference=VsReference(reference=ref_aperture, delta_note="") if ref_aperture else None,
            clamped=aperture > (ref_aperture or aperture) and max_ap > (ref_aperture or 0),
        )
    )
    settings.append(vs_ref("shutter_speed", ref_shutter, round(shutter, 4), "s"))
    settings.append(vs_ref("iso", ref_iso, round(iso), "iso"))

    wb = "daylight"
    if target_ev < 10:
        wb = "tungsten"
    settings.append(
        CameraSetting(
            key="white_balance_mode",
            value=wb,
            unit=None,
            reason="根据目标曝光与场景推荐白平衡模式",
        )
    )

    return settings, warnings


def _aperture_reason(ref: float | None, chosen: float, max_ap: float) -> str:
    parts = []
    if ref:
        parts.append(f"参考片 f/{ref:g}")
    if chosen >= max_ap - 0.05:
        parts.append(f"镜头最大光圈 f/{max_ap:g}")
    else:
        parts.append(f"建议 f/{chosen:g} 以平衡景深与进光量")
    return "；".join(parts)

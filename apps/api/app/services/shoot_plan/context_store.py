from app.schemas.shoot_context import GearProfile, ShootingContext


def pack_stored_context(ctx: ShootingContext, gear: GearProfile) -> dict:
    return {
        **ctx.model_dump(mode="json"),
        "gear_profile": gear.model_dump(mode="json"),
    }


def unpack_stored_context(data: dict) -> tuple[ShootingContext, GearProfile | None]:
    payload = dict(data)
    gear_raw = payload.pop("gear_profile", None)
    ctx = ShootingContext.model_validate(payload)
    gear = GearProfile.model_validate(gear_raw) if gear_raw else None
    return ctx, gear

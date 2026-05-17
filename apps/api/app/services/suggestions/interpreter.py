from app.schemas.param import AnalysisParams


def build_interpretation(params: AnalysisParams) -> str:
    parts: list[str] = []
    if params.aperture and isinstance(params.aperture.value, (int, float)):
        f = float(params.aperture.value)
        if f <= 2.8:
            parts.append(f"光圈 f/{f} 较大，景深较浅，主体分离感强。")
        else:
            parts.append(f"光圈 f/{f} 较小，景深较深，画面更清晰。")
    if params.shutter_speed and isinstance(params.shutter_speed.value, (int, float)):
        sec = float(params.shutter_speed.value)
        if sec < 0.008:
            parts.append("快门较快，适合凝固运动或手持防抖。")
        else:
            parts.append("快门较慢，需注意手持稳定或使用三脚架。")
    if params.iso and isinstance(params.iso.value, (int, float)):
        iso = float(params.iso.value)
        if iso > 1600:
            parts.append("ISO 较高，暗光可用但噪点可能增加。")
        else:
            parts.append("ISO 适中，画质与亮度较均衡。")
    if not parts:
        return "未能读取完整参数，以下为基于场景的通用参考建议。"
    return " ".join(parts[:3])

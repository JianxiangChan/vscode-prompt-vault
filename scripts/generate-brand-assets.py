#!/usr/bin/env python3
"""Generate Prompt Vault's raster brand assets.

Usage: python scripts/generate-brand-assets.py
Requires Pillow and NumPy. The canonical vector source is media/icon.svg.
"""

from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont


ROOT = Path(__file__).resolve().parent.parent
MEDIA = ROOT / "media"
W = H = 1024
FONTS = Path("C:/Windows/Fonts")


def rounded_mask(size: tuple[int, int], box: tuple[int, int, int, int], radius: int) -> Image.Image:
    mask = Image.new("L", size, 0)
    ImageDraw.Draw(mask).rounded_rectangle(box, radius=radius, fill=255)
    return mask


def shifted_gradient(width: int, height: int, top: list[int], bottom: list[int], alpha: int = 255) -> Image.Image:
    ramp = np.linspace(0.0, 1.0, height, dtype=np.float32)[:, None, None]
    upper = np.asarray(top, dtype=np.float32)
    lower = np.asarray(bottom, dtype=np.float32)
    rows = np.repeat(upper[None, None, :] * (1 - ramp) + lower[None, None, :] * ramp, width, axis=1)
    channel = np.full((height, width, 1), alpha, dtype=np.float32)
    return Image.fromarray(np.rint(np.concatenate([rows, channel], axis=2)).astype(np.uint8), "RGBA")


def gradient_card(
    box: tuple[int, int, int, int],
    radius: int,
    top: list[int],
    bottom: list[int],
    alpha: int = 255,
) -> Image.Image:
    layer = shifted_gradient(W, H, top, bottom, alpha)
    mask = rounded_mask((W, H), box, radius)
    if alpha != 255:
        mask = mask.point(lambda value: value * alpha // 255)
    layer.putalpha(mask)
    return layer


def upright_card(
    cx: int,
    cy: int,
    width: int,
    height: int,
    radius: int,
    top: list[int],
    bottom: list[int],
    alpha: int = 255,
) -> tuple[Image.Image, tuple[int, int, int, int]]:
    box = (cx - width // 2, cy - height // 2, cx + width // 2, cy + height // 2)
    return gradient_card(box, radius, top, bottom, alpha), box


def rotate_about(image: Image.Image, angle: float, center: tuple[int, int]) -> Image.Image:
    return image.rotate(angle, resample=Image.Resampling.BICUBIC, center=center)


def add_with_shadow(base: Image.Image, layer: Image.Image, *, offset: int, blur: int, opacity: float) -> Image.Image:
    alpha = layer.getchannel("A")
    shadow_mask = Image.new("L", (W, H), 0)
    shadow_mask.paste(alpha, (0, offset))
    shadow_mask = shadow_mask.filter(ImageFilter.GaussianBlur(blur)).point(lambda value: int(value * opacity))
    shadow = Image.new("RGBA", (W, H), (2, 8, 37, 255))
    shadow.putalpha(shadow_mask)
    return Image.alpha_composite(Image.alpha_composite(base, shadow), layer)


def horizontal_gradient(width: int, height: int, left: list[int], right: list[int]) -> Image.Image:
    ramp = np.linspace(0.0, 1.0, width, dtype=np.float32)[None, :, None]
    a = np.asarray(left, dtype=np.float32)
    b = np.asarray(right, dtype=np.float32)
    cols = np.repeat(a[None, None, :] * (1 - ramp) + b[None, None, :] * ramp, height, axis=0)
    return Image.fromarray(np.rint(cols).astype(np.uint8), "RGB").convert("RGBA")


def draw_sparkle(layer: Image.Image, cx: int, cy: int, size: int, top: list[int], bottom: list[int]) -> Image.Image:
    inner = max(3, size * 0.235)
    points = [
        (cx, cy - size),
        (cx + inner, cy - inner),
        (cx + size, cy),
        (cx + inner, cy + inner),
        (cx, cy + size),
        (cx - inner, cy + inner),
        (cx - size, cy),
        (cx - inner, cy - inner),
    ]
    mask = Image.new("L", (W, H), 0)
    ImageDraw.Draw(mask).polygon(points, fill=255)
    yy = np.arange(H, dtype=np.float32)[:, None, None]
    ramp = np.clip((yy - (cy - size)) / (2 * size), 0.0, 1.0)
    rows = np.asarray(top, dtype=np.float32) * (1 - ramp) + np.asarray(bottom, dtype=np.float32) * ramp
    pixels = np.broadcast_to(rows, (H, W, 3)).astype(np.uint8)
    grad = Image.fromarray(pixels, "RGB").convert("RGBA")
    grad.putalpha(mask)
    return Image.alpha_composite(layer, grad)


def make_icon() -> Image.Image:
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    x = xx / (W - 1)
    y = yy / (H - 1)

    # Deep midnight-to-royal gradient with restrained cyan and indigo light.
    t = np.clip(0.56 * x + 0.44 * y, 0.0, 1.0)
    low = np.array([10, 18, 62], dtype=np.float32)
    middle = np.array([18, 43, 137], dtype=np.float32)
    high = np.array([8, 105, 183], dtype=np.float32)
    first = np.clip(t / 0.52, 0.0, 1.0)[..., None]
    second = np.clip((t - 0.52) / 0.48, 0.0, 1.0)[..., None]
    rgb = (low * (1 - first) + middle * first) * (1 - second) + high * second
    for gx, gy, radius, color, strength in [
        (0.77, 0.16, 0.62, (66, 198, 255), 0.24),
        (0.10, 0.94, 0.68, (115, 86, 242), 0.16),
        (0.93, 0.85, 0.52, (31, 221, 219), 0.11),
    ]:
        distance = ((x - gx) ** 2 + (y - gy) ** 2) / (radius * radius)
        glow = (np.exp(-2.5 * distance) * strength)[..., None]
        rgb = rgb * (1 - glow) + np.asarray(color, dtype=np.float32) * glow

    tile_mask = rounded_mask((W, H), (0, 0, W - 1, H - 1), 228)
    canvas = Image.fromarray(np.clip(np.rint(rgb), 0, 255).astype(np.uint8), "RGB").convert("RGBA")
    canvas.putalpha(tile_mask)

    rim = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(rim).rounded_rectangle((15, 15, W - 16, H - 16), radius=213, outline=(196, 229, 255, 33), width=7)
    canvas = Image.alpha_composite(canvas, rim)

    # Rear-left azure card.
    rear_left, box = upright_card(358, 504, 372, 474, 72, [133, 206, 255], [61, 144, 255], alpha=232)
    details = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    draw = ImageDraw.Draw(details)
    lx, ty = box[0] + 58, box[1] + 104
    draw.rounded_rectangle((lx, ty, lx + 148, ty + 22), radius=11, fill=(255, 255, 255, 96))
    draw.rounded_rectangle((lx, ty + 60, lx + 235, ty + 78), radius=9, fill=(255, 255, 255, 67))
    draw.rounded_rectangle((lx, ty + 105, lx + 184, ty + 123), radius=9, fill=(255, 255, 255, 54))
    rear_left = Image.alpha_composite(rear_left, details)
    outline = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(outline).rounded_rectangle(box, radius=72, outline=(235, 248, 255, 73), width=6)
    rear_left = Image.alpha_composite(rear_left, outline)
    rear_left = rotate_about(rear_left, 17, (358, 504))
    canvas = add_with_shadow(canvas, rear_left, offset=24, blur=26, opacity=0.31)

    # Rear-right aqua card.
    rear_right, box = upright_card(665, 512, 354, 460, 70, [111, 239, 235], [27, 182, 212], alpha=231)
    details = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    draw = ImageDraw.Draw(details)
    lx, ty = box[0] + 52, box[1] + 100
    draw.rounded_rectangle((lx, ty, lx + 138, ty + 22), radius=11, fill=(255, 255, 255, 101))
    draw.rounded_rectangle((lx, ty + 60, lx + 224, ty + 78), radius=9, fill=(255, 255, 255, 72))
    draw.rounded_rectangle((lx, ty + 105, lx + 172, ty + 123), radius=9, fill=(255, 255, 255, 58))
    rear_right = Image.alpha_composite(rear_right, details)
    outline = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(outline).rounded_rectangle(box, radius=70, outline=(231, 255, 255, 83), width=6)
    rear_right = Image.alpha_composite(rear_right, outline)
    rear_right = rotate_about(rear_right, -16, (665, 512))
    canvas = add_with_shadow(canvas, rear_right, offset=24, blur=26, opacity=0.3)

    # Hero card: porcelain white with a hint of ice-blue.
    front, box = upright_card(496, 504, 418, 552, 82, [255, 255, 255], [221, 237, 255], alpha=255)
    highlight = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(highlight).rounded_rectangle((box[0] + 5, box[1] + 5, box[2] - 5, box[3] - 5), radius=78, outline=(255, 255, 255, 170), width=5)
    front = Image.alpha_composite(front, highlight)

    accent = horizontal_gradient(W, H, [32, 124, 255], [5, 191, 212]).convert("RGB").convert("RGBA")
    pill_mask = rounded_mask((W, H), (357, 311, 471, 344), 16)
    accent.putalpha(pill_mask)
    front = Image.alpha_composite(front, accent)

    text_ink = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    draw = ImageDraw.Draw(text_ink)
    draw.rounded_rectangle((357, 399, 638, 432), radius=16, fill=(18, 42, 111, 255))
    draw.rounded_rectangle((357, 462, 587, 493), radius=15, fill=(25, 58, 143, 255))
    draw.rounded_rectangle((357, 523, 541, 554), radius=15, fill=(30, 92, 188, 255))
    front = Image.alpha_composite(front, text_ink)

    # A warm little spark: the quiet magic of a reusable prompt.
    star_mask = Image.new("L", (W, H), 0)
    sparkle_cx, sparkle_cy, sparkle_size = 609, 652, 57
    inner_size = sparkle_size * 0.235
    star_points = [
        (sparkle_cx, sparkle_cy - sparkle_size),
        (sparkle_cx + inner_size, sparkle_cy - inner_size),
        (sparkle_cx + sparkle_size, sparkle_cy),
        (sparkle_cx + inner_size, sparkle_cy + inner_size),
        (sparkle_cx, sparkle_cy + sparkle_size),
        (sparkle_cx - inner_size, sparkle_cy + inner_size),
        (sparkle_cx - sparkle_size, sparkle_cy),
        (sparkle_cx - inner_size, sparkle_cy - inner_size),
    ]
    ImageDraw.Draw(star_mask).polygon(star_points, fill=255)
    blurred = star_mask.filter(ImageFilter.GaussianBlur(18)).point(lambda value: int(value * 0.38))
    # Tint only the alpha mask; RGB is uniform warm amber.
    glow = Image.new("RGBA", (W, H), (255, 170, 63, 0))
    glow.putalpha(blurred)
    front = Image.alpha_composite(front, glow)
    front = draw_sparkle(front, sparkle_cx, sparkle_cy, sparkle_size, [255, 239, 166], [255, 174, 72])
    front = draw_sparkle(front, 666, 590, 17, [255, 249, 214], [255, 204, 108])
    front = rotate_about(front, 4, (496, 504))
    canvas = add_with_shadow(canvas, front, offset=28, blur=30, opacity=0.46)

    # Keep every pixel inside the rounded tile, including soft shadows.
    canvas.putalpha(tile_mask)
    return canvas


def font(name: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(FONTS / name), size)


def make_social_preview(icon_master: Image.Image) -> Image.Image:
    width, height = 1280, 640
    yy, xx = np.mgrid[0:height, 0:width].astype(np.float32)
    x = xx / (width - 1)
    y = yy / (height - 1)
    t = np.clip(0.72 * x + 0.28 * y, 0.0, 1.0)[..., None]
    rgb = np.array([6, 13, 36], dtype=np.float32) * (1 - t) + np.array([12, 27, 68], dtype=np.float32) * t
    for gx, gy, radius_x, radius_y, color, strength in [
        (0.79, 0.27, 0.43, 0.78, (26, 111, 245), 0.47),
        (0.08, 0.95, 0.46, 0.68, (9, 175, 204), 0.22),
        (0.58, 1.08, 0.52, 0.48, (73, 73, 217), 0.16),
    ]:
        distance = ((x - gx) / radius_x) ** 2 + ((y - gy) / radius_y) ** 2
        glow = (np.exp(-1.8 * distance) * strength)[..., None]
        rgb = rgb * (1 - glow) + np.array(color, dtype=np.float32) * glow
    canvas = Image.fromarray(np.clip(np.rint(rgb), 0, 255).astype(np.uint8), "RGB").convert("RGBA")

    # Fine dotted grid, kept away from the reading area.
    dots = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    dots_draw = ImageDraw.Draw(dots)
    for dx in range(18, width, 34):
        for dy in range(18, height, 34):
            dots_draw.ellipse((dx - 1, dy - 1, dx + 1, dy + 1), fill=(178, 219, 255, 22))
    canvas = Image.alpha_composite(canvas, dots)

    # A restrained top-edge spectral highlight.
    strip = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    strip_draw = ImageDraw.Draw(strip)
    for dx in range(width):
        phase = dx / width
        alpha = int(165 * max(0.0, 1 - abs(phase - 0.42) / 0.52))
        color = (int(41 + 96 * phase), int(173 + 40 * phase), 255, max(0, alpha))
        strip_draw.line((dx, 0, dx, 3), fill=color)
    canvas = Image.alpha_composite(canvas, strip)

    # Floating app icon with a soft colored shadow and tiny decorative sparks.
    icon_size = 212
    icon = icon_master.resize((icon_size, icon_size), Image.Resampling.LANCZOS)
    ix, iy = 94, 208
    halo = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    halo_draw = ImageDraw.Draw(halo)
    halo_draw.rounded_rectangle((ix + 6, iy + 16, ix + icon_size - 4, iy + icon_size + 20), radius=52, fill=(1, 7, 28, 170))
    halo = halo.filter(ImageFilter.GaussianBlur(24))
    canvas = Image.alpha_composite(canvas, halo)
    canvas.alpha_composite(icon, (ix, iy))

    deco = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    draw_deco = ImageDraw.Draw(deco)
    for sx, sy, size, color in [(1144, 125, 20, (119, 221, 255, 135)), (1172, 179, 8, (119, 221, 255, 112)), (323, 122, 11, (255, 211, 119, 150)), (1114, 545, 12, (141, 180, 255, 108))]:
        q = size * 0.235
        pts = [(sx, sy - size), (sx + q, sy - q), (sx + size, sy), (sx + q, sy + q), (sx, sy + size), (sx - q, sy + q), (sx - size, sy), (sx - q, sy - q)]
        draw_deco.polygon(pts, fill=color)
    canvas = Image.alpha_composite(canvas, deco)

    # Typography.
    draw = ImageDraw.Draw(canvas)
    x_text = 364
    draw.text((x_text, 154), "LOCAL-FIRST PROMPT LIBRARY  /  VS CODE", font=font("segoeuib.ttf", 23), fill=(103, 220, 255, 255))
    draw.text((x_text - 4, 192), "Prompt Vault", font=font("segoeuib.ttf", 106), fill=(246, 250, 255, 255))
    draw.text((x_text, 331), "本地优先的 VS Code 提示词模板库", font=font("msyhbd.ttc", 39), fill=(209, 224, 255, 255))

    chip_font = font("msyh.ttc", 24)
    labels = ["38 条内置模板", "8 个分类", "原生编辑器插入", "JSON 备份互通"]
    cx = x_text
    cy = 429
    chip_height = 58
    for index, label in enumerate(labels):
        text_width = int(draw.textlength(label, font=chip_font))
        chip_width = text_width + 48
        chip = Image.new("RGBA", (width, height), (0, 0, 0, 0))
        ImageDraw.Draw(chip).rounded_rectangle((cx, cy, cx + chip_width, cy + chip_height), radius=20, fill=(52, 113, 229, 47), outline=(112, 191, 255, 108), width=2)
        canvas = Image.alpha_composite(canvas, chip)
        draw = ImageDraw.Draw(canvas)
        draw.text((cx + 24, cy + 12), label, font=chip_font, fill=(216, 237, 255, 255))
        cx += chip_width + 14

    draw = ImageDraw.Draw(canvas)
    draw.line((x_text, 545, 1178, 545), fill=(126, 168, 243, 57), width=2)
    draw.text((x_text, 568), "从灵感到提示词，只差一次插入。", font=font("msyh.ttc", 27), fill=(158, 192, 240, 255))
    return canvas.convert("RGB")


def main() -> None:
    MEDIA.mkdir(exist_ok=True)
    icon_master = make_icon()
    icon_256 = icon_master.resize((256, 256), Image.Resampling.LANCZOS)
    icon_256.save(MEDIA / "icon.png", optimize=True)
    icon_256.resize((128, 128), Image.Resampling.LANCZOS).save(MEDIA / "icon-128.png", optimize=True)
    make_social_preview(icon_master).save(MEDIA / "social-preview.png", optimize=True)
    print(f"Wrote {MEDIA / 'icon.png'} (256x256)")
    print(f"Wrote {MEDIA / 'icon-128.png'} (128x128, Marketplace publisher avatar)")
    print(f"Wrote {MEDIA / 'social-preview.png'} (1280x640)")


if __name__ == "__main__":
    main()

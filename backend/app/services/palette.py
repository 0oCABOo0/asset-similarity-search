"""Utilities for extracting a small set of dominant image colors."""

from __future__ import annotations

from PIL import Image, ImageOps


def extract_dominant_colors(image: Image.Image, color_count: int = 5) -> list[str]:
    """Return dominant visible colors as HEX strings, ordered by pixel share."""
    if color_count < 1:
        return []

    rgba = ImageOps.exif_transpose(image).convert("RGBA")
    rgba.thumbnail((160, 160))

    # Transparent pixels should not turn into black or white palette entries.
    pixels = [
        (red, green, blue)
        for red, green, blue, alpha in rgba.getdata()
        if alpha >= 24
    ]
    if not pixels:
        return []

    pixel_strip = Image.new("RGB", (len(pixels), 1))
    pixel_strip.putdata(pixels)
    quantized = pixel_strip.quantize(
        colors=min(color_count, len(set(pixels))),
        method=Image.Quantize.MEDIANCUT,
    )

    counts = quantized.getcolors(maxcolors=max(1, len(pixels))) or []
    palette = quantized.getpalette() or []
    counts.sort(reverse=True)

    result: list[str] = []
    for _, palette_index in counts[:color_count]:
        offset = palette_index * 3
        if offset + 2 >= len(palette):
            continue
        red, green, blue = palette[offset : offset + 3]
        color = f"#{red:02X}{green:02X}{blue:02X}"
        if color not in result:
            result.append(color)

    return result

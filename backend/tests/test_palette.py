from PIL import Image, ImageDraw

from app.services.palette import extract_dominant_colors


def test_extracts_dominant_colors_in_order():
    image = Image.new("RGB", (100, 100), "red")
    draw = ImageDraw.Draw(image)
    draw.rectangle((50, 0, 99, 99), fill="blue")

    colors = extract_dominant_colors(image)

    assert colors[:2] == ["#0000FF", "#FF0000"]


def test_ignores_fully_transparent_pixels():
    image = Image.new("RGBA", (100, 100), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    draw.rectangle((10, 10, 89, 89), fill=(20, 200, 80, 255))

    colors = extract_dominant_colors(image)

    assert colors == ["#14C850"]

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "resources" / "icon.png"
BUILD = ROOT / "build"
RESOURCES = ROOT / "resources"

ACCENT = (0, 153, 255)
CANVAS = (9, 9, 9)
INK = (255, 255, 255)
MUTED = (153, 153, 153)


def recolor_to_accent(img: Image.Image) -> Image.Image:
    src = img.convert("RGBA")
    pixels = src.load()
    width, height = src.size
    for y in range(height):
        for x in range(width):
            r, g, b, a = pixels[x, y]
            if a == 0:
                continue
            if b > r + 30 and b > 70:
                luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255
                scale = 0.55 + luma * 0.7
                pixels[x, y] = (
                    min(255, int(ACCENT[0] * scale)),
                    min(255, int(ACCENT[1] * scale)),
                    min(255, int(ACCENT[2] * scale)),
                    a,
                )
    return src


def rounded_app_icon(mark: Image.Image, size: int = 1024) -> Image.Image:
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    radius = int(size * 0.22)
    tile = Image.new("RGBA", (size, size), (*CANVAS, 255))
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, size - 1, size - 1), radius=radius, fill=255)
    canvas.paste(tile, (0, 0), mask)

    pad = int(size * 0.14)
    logo = mark.resize((size - pad * 2, size - pad * 2), Image.Resampling.LANCZOS)
    canvas.paste(logo, (pad, pad), logo)
    return canvas


def save_ico(img: Image.Image, path: Path) -> None:
    sizes = [256, 128, 64, 48, 32, 24, 16]
    images = [img.resize((size, size), Image.Resampling.LANCZOS) for size in sizes]
    images[0].save(path, format="ICO", sizes=[(size, size) for size in sizes])


def try_font(size: int) -> ImageFont.ImageFont:
    for name in ("segoeui.ttf", "SegoeUI.ttf", "arial.ttf", "calibri.ttf"):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            continue
    return ImageFont.load_default()


def make_sidebar(mark: Image.Image) -> Image.Image:
    img = Image.new("RGB", (164, 314), CANVAS)
    draw = ImageDraw.Draw(img)
    logo = mark.resize((92, 92), Image.Resampling.LANCZOS)
    img.paste(logo, (36, 48), logo)
    font = try_font(18)
    small = try_font(12)
    draw.text((82, 160), "Bakaláři", fill=INK, font=font, anchor="mm")
    draw.text((82, 184), "Client", fill=MUTED, font=small, anchor="mm")
    draw.rectangle((24, 292, 140, 296), fill=ACCENT)
    return img


def make_header(mark: Image.Image) -> Image.Image:
    img = Image.new("RGB", (150, 57), CANVAS)
    logo = mark.resize((36, 36), Image.Resampling.LANCZOS)
    img.paste(logo, (12, 10), logo)
    draw = ImageDraw.Draw(img)
    draw.text((58, 28), "Bakaláři", fill=INK, font=try_font(16), anchor="lm")
    return img


def main() -> None:
    BUILD.mkdir(exist_ok=True)
    mark = recolor_to_accent(Image.open(SRC))
    mark.save(RESOURCES / "icon.png")

    app_icon = rounded_app_icon(mark, 1024)
    app_icon.save(BUILD / "icon.png")
    save_ico(app_icon, BUILD / "icon.ico")

    make_sidebar(mark).save(BUILD / "installerSidebar.bmp")
    make_header(mark).save(BUILD / "installerHeader.bmp")
    print("icons ready")


if __name__ == "__main__":
    main()

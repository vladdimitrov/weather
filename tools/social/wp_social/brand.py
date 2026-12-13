"""The WeatherPulse logo on the pictures (13 Dec 2026, owner): the Earth with the gold pulse and "WeatherPulse",
a transparent PNG in the site (images/brand/logo-full.png), pasted on the post cards and the share cards."""
from pathlib import Path

from PIL import Image

LOGO = Path(__file__).resolve().parents[3] / "images" / "brand" / "logo-full.png"


def logo(height: int):
    """The logo at this height, or None when the file is missing (the card then keeps the name in text)."""
    if not LOGO.exists():
        return None
    im = Image.open(LOGO).convert("RGBA")
    return im.resize((round(im.width * height / im.height), height), Image.LANCZOS)


def paste(img, xy, height: int, anchor: str = "lt") -> bool:
    """Paste the logo; anchor "lt" = left/top at xy, "mm" = centred on xy. False if there is no logo."""
    mark = logo(height)
    if mark is None:
        return False
    x, y = xy
    if anchor == "mm":
        x, y = round(x - mark.width / 2), round(y - mark.height / 2)
    if img.mode == "RGBA":
        img.alpha_composite(mark, (int(x), int(y)))
    else:
        img.paste(mark, (int(x), int(y)), mark)
    return True


def footer(img, d, width: int, y: int, site_label: str, font_small):
    """The bottom of a 1080x1350 post: the logo, and the address under it in small letters."""
    if paste(img, (width / 2, y - 16), 70, "mm"):
        d.text((width / 2, y + 36), site_label, font=font_small, fill=(210, 220, 245), anchor="mm")
        return True
    return False

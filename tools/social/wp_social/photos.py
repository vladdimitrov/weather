"""The owner's pictures behind the post cards (15 Dec 2026, owner: "супер са").

assets/photos/ holds the owner's AI pictures (1672x941): the Moon, the aurora, cloudy mountains, a ski piste at
sunrise, the sea (Nesebar) and the Earth. A card takes one, cropped to 1080x1350 and darker at the top and bottom
for the text. A missing file gives None and the card keeps its drawn background."""
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

DIR = Path(__file__).resolve().parents[1] / "assets" / "photos"

# name: (horizontal centre, vertical centre, zoom, darkness at the middle, at the top/bottom)
CROPS = {
    "moon": (0.235, 0.36, 1.12, 0.15, 0.45),   # the Moon in the middle, under the title
    "aurora": (0.55, 0.5, 1.0, 0.20, 0.50),
    "cloud": (0.62, 0.5, 1.0, 0.35, 0.55),
    "ski": (0.62, 0.5, 1.0, 0.35, 0.55),
    "sea": (0.5, 0.5, 1.0, 0.35, 0.55),        # the right edge with the generator's mark stays out of the crop
    "earth": (0.6, 0.5, 1.0, 0.30, 0.55),
}


def background(name: str, size=(1080, 1350)):
    """The picture `name` as an RGB image of `size`, or None when its file is missing."""
    path = DIR / f"{name}.jpg"
    if not path.exists():
        return None
    W, H = size
    cx, cy, zoom, mid, edge = CROPS[name]
    im = Image.open(path).convert("RGB")
    s = max(W / im.width, H / im.height) * zoom
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    x = min(max(0, round(im.width * cx - W / 2)), im.width - W)
    y = min(max(0, round(im.height * cy - H / 2)), im.height - H)
    im = im.crop((x, y, x + W, y + H)).filter(ImageFilter.UnsharpMask(1.2, 40, 2))
    a = np.asarray(im).astype(np.float32)
    t = np.linspace(0, 1, H)[:, None, None]
    dark = mid + (edge - mid) * np.abs(t - 0.45) / 0.55
    return Image.fromarray(np.clip(a * (1 - dark), 0, 255).astype(np.uint8))


def forecast_photo(icons, month: int) -> str:
    """The picture for the forecast card: winter (November-April) snow or a clear sky in most cities → the ski
    piste, otherwise the cloudy mountains; May-October a clear sky in most → the sea, otherwise the Earth
    (no snowy peaks in summer, no sunny sea under rain)."""
    icons = list(icons)
    half = len(icons) / 2
    clear = sum(i in ("sun", "partly") for i in icons)
    if month in (11, 12, 1, 2, 3, 4):
        return "ski" if clear + sum(i == "snow" for i in icons) > half else "cloud"
    return "sea" if clear > half else "earth"

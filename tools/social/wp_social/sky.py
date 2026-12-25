"""The daily post "Небето днес": one card with the Moon of today above (phase, % lit, moonrise and moonset in Sofia, days
to the full Moon) and today's Kp of NOAA by hours below. Once a day, in the morning; links with utm_campaign=sky.
The Kp 5+ and main-phase alerts (alerts.py) stay as they are."""
import json
import logging
import math
import subprocess
from datetime import date, datetime
from pathlib import Path
from zoneinfo import ZoneInfo

import numpy as np
import requests
from PIL import Image, ImageDraw

from . import brand
from .alerts import MONTH_SLUG, _post, level_of, storm_tomorrow
from .alerts_render import _kp_color, _land, _moon_disc, _ridge, _sky, _text, _to_image
from .config import ROOT
from .hosting import Hosting
from .render import H, MONTHS, W, _font, bg_date
from .utm import tagged

log = logging.getLogger(__name__)

SKY_JS = ROOT.parent.parent / ".github" / "scripts" / "sky-today.js"


def moon_today(day: date):
    """The Moon of the day from the site's own code (js/moon.js)."""
    out = subprocess.run(["node", str(SKY_JS), day.isoformat()], capture_output=True, text=True, encoding="utf-8", check=True)
    return json.loads(out.stdout)


def moon_icon(angle: float) -> str:
    return "🌑🌒🌓🌔🌕🌖🌗🌘"[int((angle + 22.5) % 360 // 45)]


def lit_disc(R: int, seed: int, angle: float):
    """The Moon as seen from Bulgaria: angle 0 new, 90 first quarter (right half lit), 180 full, 270 last quarter."""
    arr = np.asarray(_moon_disc(R, seed)).astype(np.float32)
    s = 2 * R
    yy, xx = np.mgrid[0:s, 0:s].astype(np.float32)
    x, y = (xx - R + 0.5) / R, (yy - R + 0.5) / R
    edge = math.cos(math.radians(angle)) * np.sqrt(np.clip(1 - y * y, 0, 1))
    side = x - edge if angle < 180 else -x - edge
    arr[..., :3] *= (0.05 + 0.95 * np.clip(side / 0.05 + 0.5, 0, 1))[..., None]
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGBA")


def _days_text(moon):
    d = moon["fullDays"]
    return "пълнолуние утре" if d == 1 else f"{d} дни до пълнолуние"


def render_sky(day: date, moon: dict, slots, site_label: str, out_path: Path):
    """slots: [(start 'HH:MM', end 'HH:MM', kp), ...] of the day in Bulgarian time; empty: the card is the Moon only."""
    seed = day.toordinal()
    img = _land(_sky((3, 6, 18), (16, 26, 52), seed, 1000, avoid=[(60, 220)]), _ridge(seed + 20, 1240, 110, 0.55),
                (8, 12, 22), fade_to=(4, 6, 12))
    image = _to_image(img).convert("RGBA")
    R, cx, cy = 190, 290, 470
    image.alpha_composite(lit_disc(R, 11, moon["angle"]), (cx - R, cy - R))
    if slots:
        panel = Image.new("RGBA", image.size, (0, 0, 0, 0))
        ImageDraw.Draw(panel).rounded_rectangle([50, 750, W - 50, 1215], radius=30, fill=(4, 6, 16, 175))
        image = Image.alpha_composite(image, panel)
    image = image.convert("RGB")
    d = ImageDraw.Draw(image)
    d.ellipse((cx - R, cy - R, cx + R, cy + R), outline=(70, 78, 110), width=2)
    _text(d, (W / 2, 110), "НЕБЕТО ДНЕС", _font(72, True), "white")
    _text(d, (W / 2, 190), bg_date(day), _font(38), (220, 228, 255))

    x, right = 540, W - 60
    size = 54
    while size > 30 and d.textlength(moon["phase"], font=_font(size, True)) > right - x:
        size -= 2
    d.text((x, 335), moon["phase"], font=_font(size, True), fill="white", anchor="lm")
    lines = [f"в {moon['phaseTime']} ч." if moon["phaseTime"] else "", f"осветена {moon['percent']} %",
             f"изгрява в {moon['rise']} ч." if moon["rise"] else "днес не изгрява",
             f"залязва в {moon['set']} ч." if moon["set"] else "днес не залязва"]
    y = 405
    for line in filter(None, lines):
        d.text((x, y), line, font=_font(36), fill=(215, 224, 255), anchor="lm")
        y += 54
    d.text((x, y + 8), _days_text(moon), font=_font(36, True), fill=(234, 199, 107), anchor="lm")
    d.text((cx, cy + R + 32), "часовете са за София", font=_font(24), fill=(170, 180, 215), anchor="mm")

    if slots:
        max_kp = max(kp for _, _, kp in slots)
        level, scale = level_of(max_kp)
        head = f"{level}{f' ({scale})' if scale else ''}, Kp до {round(max_kp)}"
        if not scale:
            head = "Магнитно поле: " + head[0].lower() + head[1:]
        size = 36
        while size > 24 and d.textlength(head, font=_font(size, True)) > W - 180:
            size -= 2
        d.text((90, 800), head, font=_font(size, True), fill="white", anchor="lm")
        left, end, top, bottom = 130, W - 90, 850, 1110
        for k in (0, 3, 6, 9):
            yk = bottom - (bottom - top) * k / 9
            d.line([(left, yk), (end, yk)], fill=(70, 78, 110), width=1)
            d.text((left - 18, yk), str(k), font=_font(24), fill=(190, 198, 230), anchor="rm")
        y5 = bottom - (bottom - top) * 5 / 9
        d.line([(left, y5), (end, y5)], fill="#FBC02D", width=3)
        d.text((end, y5 - 6), "буря", font=_font(24, True), fill="#FBC02D", anchor="rb")
        bw = (end - left) / len(slots)
        for i, (start, _stop, kp) in enumerate(slots):
            x0, x1 = left + i * bw + 10, left + (i + 1) * bw - 10
            d.rounded_rectangle([x0, min(bottom - (bottom - top) * min(kp, 9) / 9, bottom - 6), x1, bottom], radius=10, fill=_kp_color(kp))
            d.text(((x0 + x1) / 2, bottom + 28), start, font=_font(26), fill=(210, 216, 245), anchor="mm")
        d.text((W / 2, 1185), "Kp по часове, българско време · прогноза на NOAA", font=_font(26), fill=(200, 206, 238), anchor="mm")
    if not brand.footer(image, d, W, 1290, site_label, _font(28)):
        _text(d, (W / 2, 1290), site_label, _font(44, True), "white")
    Path(out_path).parent.mkdir(parents=True, exist_ok=True)
    image.save(out_path, "JPEG", quality=92)
    return Path(out_path)


def build_sky_caption(day: date, moon: dict, slots, site: str, hashtags: str) -> str:
    phase = f"{moon['phase']} днес в {moon['phaseTime']} ч." if moon["phaseTime"] else f"{moon['phase']}, осветена {moon['percent']} %."
    times = [f"изгрява в {moon['rise']} ч." if moon["rise"] else "", f"залязва в {moon['set']} ч." if moon["set"] else ""]
    times = " и ".join(t for t in times if t).replace(" ч. и", " и")
    lines = [f"✨ Небето днес – {bg_date(day)}", "", f"{moon_icon(moon['angle'])} {phase}" + (f" В София {times}" if times else "")]
    if not moon["phaseTime"] or moon["phase"] != "Пълнолуние":
        lines.append(f"До пълнолуние: {moon['fullDays']} {'ден' if moon['fullDays'] == 1 else 'дни'}.")
    if slots:
        max_kp = max(kp for _, _, kp in slots)
        level, scale = level_of(max_kp)
        peak = max(slots, key=lambda s: s[2])
        lines += ["", f"🧲 Магнитно поле: {level.lower()}{f' ({scale})' if scale else ''}, Kp до {round(max_kp)}, най-много {peak[0]}–{peak[1]} ч."]
        lines += ["", f"По часове: {tagged(f'{site}/magnitni-buri/dnes/', 'sky', 'kp')}"]
    lines += ["" if not slots else None,
              f"Лунен календар: {tagged(f'{site}/luna/{day.year}/{MONTH_SLUG[day.month - 1]}/', 'sky', 'moon')}", "", hashtags]
    return "\n".join(line for line in lines if line is not None)


def run_sky(cfg, make_client, dry_run=False, sample=False, force=False):
    scfg = cfg.get("sky", {})
    if not scfg.get("enabled", False) and not dry_run:
        log.info("The daily sky post is off (sky.enabled in config.yaml).")
        return None
    tz = ZoneInfo(cfg["timezone"])
    day = datetime.now(tz).date()
    site = cfg["site_url"].rstrip("/")
    label = cfg.get("forecast", {}).get("site_label", site.split("//")[-1])
    host = Hosting(cfg.get("hosting", {}))
    name = f"sky-{day.isoformat()}.jpg"
    if not (dry_run or force) and host.already_published("-" + name):
        log.info("The sky of %s is already published – nothing to do.", day)
        return None
    moon = moon_today(day)
    if sample:
        slots = [(f"{h:02d}:00", f"{(h + 3) % 24:02d}:00", kp) for h, kp in zip(range(2, 26, 3), [2.33, 3, 1.67, 2, 3.33, 4, 2.67, 2])]
    else:
        try:
            _, slots = storm_tomorrow(tz, 0)
        except (requests.RequestException, ValueError, KeyError) as e:
            log.warning("NOAA forecast not available: %s", e)  # the card is then the Moon only
            slots = []
    img = render_sky(day, moon, slots, label, Path(cfg["output_dir"]) / name)
    caption = build_sky_caption(day, moon, slots, site, scfg.get("hashtags", "#луна #магнитнибури #небето #weatherpulse"))
    log.info("Sky image: %s", img)
    if dry_run:
        print(caption)
        return img
    _post(cfg, make_client(cfg), host, img, caption, datetime.now(tz).strftime("%Y%m%d-%H%M%S"))
    return img

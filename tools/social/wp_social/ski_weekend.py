"""The weekend at the ski resorts: a DRAFT post (card + text in queue/drafts/), nothing is posted by itself.

31 Dec 2026, owner: one post on Fridays in the same channels instead of separate channels for places. The numbers are
for the pistes (about 1700-1900 m), not for the village: with rain below there is often snow above. The heights and
points are those of the snow tables on /vremeto/bansko/, /borovets/ and /pamporovo/. Snow is the model's NEW snow only,
never its depth (see "Measured snow" in CLAUDE.md). The draft goes through the same state, issue and "Social draft"
workflow as the drafts of the warnings (warnings.py)."""
import logging
import time
from dataclasses import dataclass
from datetime import datetime, timedelta
from pathlib import Path
from statistics import median
from zoneinfo import ZoneInfo

import requests
from PIL import Image, ImageDraw

from . import brand, photos
from .render import H, MONTHS, W, _font, _gradient, draw_icon
from .utm import tagged
from .warnings import _save, _state
from .weather import OPEN_METEO, WMO

log = logging.getLogger(__name__)

RESORTS = [
    {"name": "Банско", "place": "Шилигарника", "lat": 41.805, "lon": 23.433, "elevation": 1700, "url": "/vremeto/bansko/"},
    {"name": "Боровец", "place": "Ситняково", "lat": 42.242, "lon": 23.575, "elevation": 1750, "url": "/vremeto/borovets/"},
    {"name": "Пампорово", "place": "Снежанка", "lat": 41.645, "lon": 24.68, "elevation": 1900, "url": "/vremeto/pamporovo/"},
]
DAILY = "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,snowfall_sum,wind_gusts_10m_max"
# the method of the site (js/forecast-core.js): the median of three models, the strongest gust of four; so the post says
# the same as the resort page it links to
MODELS = ["ecmwf_ifs", "icon_seamless", "gfs_seamless"]
GUST_MODELS = MODELS + ["meteofrance_seamless"]
WINDY = 60  # km/h: gusts from here on are named, lifts may stop


@dataclass
class Day:
    tmax: int
    tmin: int
    icon: str
    text: str
    gusts: int


def weekend(today):
    """(Friday, Saturday, Sunday) of the coming weekend; on a Saturday or Sunday the next one."""
    saturday = today + timedelta(days=(5 - today.weekday()) % 7 or 7)
    return saturday - timedelta(days=1), saturday, saturday + timedelta(days=1)


def kind(code, precipitation, snowfall):
    """(icon, words) at this height. The weather code is the one of the model's cell, so with precipitation the snow
    (cm) and the rest of the water (1 cm of snow is about 1.43 mm in Open-Meteo) decide between snow and rain."""
    rain = precipitation - snowfall / 0.7
    if snowfall >= 0.5:
        return ("snow", "Сняг и дъжд") if rain >= 1 else ("snow", "Сняг")
    if rain >= 0.5:
        return ("rain", "Дъжд") if rain >= 2 else ("rain", "Слаб дъжд")
    text, icon = WMO.get(code, ("Облачно", "cloud"))
    # a trace too small to matter: only the clouds are left
    return (icon, text) if icon in ("sun", "partly", "cloud", "fog") else ("cloud", "Облачно")


def read(data, today):
    """[(resort, [Saturday, Sunday], cm of new snow from Friday to Sunday)]"""
    friday, saturday, sunday = weekend(today)
    out = []
    for resort, d in zip(RESORTS, data):
        daily = d["daily"]
        at = {day: daily["time"].index(day.isoformat()) for day in (friday, saturday, sunday)}
        days = []
        for day in (saturday, sunday):
            i = at[day]
            icon, text = kind(int(daily["weather_code"][i]), daily["precipitation_sum"][i] or 0, daily["snowfall_sum"][i] or 0)
            days.append(Day(round(daily["temperature_2m_max"][i]), round(daily["temperature_2m_min"][i]), icon, text,
                            round(daily["wind_gusts_10m_max"][i] or 0)))
        out.append((resort, days, round(sum(daily["snowfall_sum"][i] or 0 for i in at.values()))))
    return out


def one_code(codes):
    """The weather code most models agree on (by icon); without agreement the middle one."""
    codes = sorted(codes)
    icons = [WMO.get(c, ("", "cloud"))[1] for c in codes]
    return next((c for c, icon in zip(codes, icons) if icons.count(icon) > 1), codes[len(codes) // 2])


def collapse(daily):
    """The answer for several models (temperature_2m_max_icon_seamless, ...) as one, with the usual names."""
    out = {"time": daily["time"]}
    for base in DAILY.split(","):
        gusts = base.startswith("wind_gusts")
        series = [daily[f"{base}_{m}"] for m in (GUST_MODELS if gusts else MODELS) if f"{base}_{m}" in daily]
        pick = max if gusts else one_code if base == "weather_code" else median
        out[base] = []
        for i in range(len(daily["time"])):
            values = [v[i] for v in series if v[i] is not None]
            out[base].append(pick(values) if values else None)
    return out


def fetch(timezone):
    params = {"latitude": ",".join(str(r["lat"]) for r in RESORTS), "longitude": ",".join(str(r["lon"]) for r in RESORTS),
              "elevation": ",".join(str(r["elevation"]) for r in RESORTS), "daily": DAILY, "timezone": timezone, "forecast_days": 9,
              "models": ",".join(GUST_MODELS)}
    for attempt in range(1, 5):  # as in weather.py: Open-Meteo is sometimes slow from CI runners
        try:
            r = requests.get(OPEN_METEO, params=params, timeout=60)
            r.raise_for_status()
            return [{"daily": collapse(d["daily"])} for d in r.json()]
        except requests.RequestException as e:
            if attempt == 4:
                raise
            log.warning("Open-Meteo attempt %d failed (%s), retrying in %ds", attempt, e, 20 * attempt)
            time.sleep(20 * attempt)


def sample(today):
    """Invented numbers with the longest texts, for a look at the card without internet."""
    times = [(today + timedelta(days=i)).isoformat() for i in range(9)]
    row = lambda code, tmax, tmin, rain, snow, gusts: {"daily": {
        "time": times, "weather_code": [code] * 9, "temperature_2m_max": [tmax] * 9, "temperature_2m_min": [tmin] * 9,
        "precipitation_sum": [rain] * 9, "snowfall_sum": [snow] * 9, "wind_gusts_10m_max": [gusts] * 9}}
    return [row(73, -10, -15, 30, 14, 85), row(61, 2, -1, 9, 4, 40), row(2, 5, -4, 0, 0, 20)]


def dates(saturday, sunday):
    if saturday.month == sunday.month:
        return f"{saturday.day}–{sunday.day} {MONTHS[sunday.month - 1]}"
    return f"{saturday.day} {MONTHS[saturday.month - 1]} – {sunday.day} {MONTHS[sunday.month - 1]}"


def snow_text(cm):
    return f"до {cm} см нов сняг" if cm >= 1 else "без нов сняг"


def render(rows, saturday, sunday, site_label, out_path):
    img = (photos.background("ski", (W, H)) or _gradient((13, 59, 122), (30, 136, 229))).convert("RGBA")
    overlay = Image.new("RGBA", img.size, (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    x0, x1, top, ch, gap = 50, W - 50, 235, 312, 24
    for k in range(len(rows)):
        y = top + k * (ch + gap)
        # darker than on the forecast card: the snow of the photo is behind small texts
        od.rounded_rectangle([x0, y, x1, y + ch], radius=28, fill=(10, 24, 54, 150))
    img = Image.alpha_composite(img, overlay)
    d = ImageDraw.Draw(img)
    d.text((W / 2, 95), "УИКЕНД НА СКИ", font=_font(62, True), fill="white", anchor="mm")
    d.text((W / 2, 165), f"Времето на пистите, {dates(saturday, sunday)}", font=_font(36), fill=(220, 235, 255), anchor="mm")
    for k, (resort, days, cm) in enumerate(rows):
        y = top + k * (ch + gap)
        d.text((x0 + 30, y + 48), resort["name"], font=_font(44, True), fill="white", anchor="lm")
        d.text((x1 - 30, y + 48), f"{resort['place']}, {resort['elevation']} м", font=_font(28), fill=(200, 222, 255), anchor="rm")
        half = (x1 - x0) / 2
        for j, day in enumerate(days):
            x = x0 + j * half
            d.text((x + 30, y + 108), ("Събота", "Неделя")[j], font=_font(28), fill=(200, 222, 255), anchor="lm")
            big = f"{day.tmax}°"
            d.text((x + 30, y + 162), big, font=_font(60, True), fill="white", anchor="lm")
            d.text((x + 44 + d.textlength(big, font=_font(60, True)), y + 168), f"/ {day.tmin}°", font=_font(38), fill=(200, 222, 255), anchor="lm")
            draw_icon(d, day.icon, x + half - 90, y + 148, 50)
            d.text((x + 30, y + 218), day.text, font=_font(28), fill=(225, 238, 255), anchor="lm")
        gusts = max(day.gusts for day in days)
        d.text((x0 + 30, y + 272), snow_text(cm).capitalize(), font=_font(32, True), fill=(160, 210, 255) if cm >= 1 else (200, 210, 230), anchor="lm")
        if gusts >= WINDY:
            d.text((x1 - 30, y + 272), f"Пориви до {gusts} км/ч", font=_font(28), fill="#FFD54F", anchor="rm")
    if not brand.footer(img, d, W, 1290, site_label, _font(28)):
        d.text((W / 2, 1290), site_label, font=_font(42, True), fill="white", anchor="mm")
    img.convert("RGB").save(out_path, "JPEG", quality=92)
    return Path(out_path)


def caption(rows, saturday, sunday, site, qcfg):
    """The queue adds its default line and hashtags unless they are in the text, so they are written here."""
    parts = []
    for resort, days, cm in rows:
        gusts = max(day.gusts for day in days)
        lines = [f"{resort['name']} ({resort['place']}, {resort['elevation']} м): {snow_text(cm)}"]
        lines += [f"{label} {day.tmin}°/{day.tmax}°, {day.text.lower()}" for label, day in zip(("събота", "неделя"), days)]
        if gusts >= WINDY:
            lines.append(f"пориви до {gusts} км/ч")
        parts.append("; ".join(lines) + f"\n{tagged(site + resort['url'], 'ski-weekend')}")
    return (f"⛷️ Уикенд на ски – {dates(saturday, sunday)}\n\n" + "\n\n".join(parts) +
            "\n\nНовият сняг е прогноза от петък до неделя за височината на пистите, не измерена покривка.\n\n"
            f"{qcfg.get('default_caption', '')}\n\n{qcfg.get('hashtags', '')} #ски #Банско #Боровец #Пампорово").strip()


def run_ski_weekend(cfg, dry_run=False, use_sample=False):
    """Writes the draft of the coming weekend once; with dry_run or a sample only to output/, no draft."""
    tz = ZoneInfo(cfg["timezone"])
    now = datetime.now(tz)
    _, saturday, sunday = weekend(now.date())
    key = f"ski-weekend-{saturday.isoformat()}"
    trial = dry_run or use_sample
    state = {"drafts": {}} if trial else _state()
    if key in state["drafts"]:
        log.info("The draft for the weekend of %s is already made.", saturday)
        return None
    site = cfg["site_url"].rstrip("/")
    rows = read(sample(now.date()) if use_sample else fetch(cfg["timezone"]), now.date())
    out_dir = Path(cfg["output_dir"]) if trial else Path(cfg["queue"]["dir"]) / "drafts"
    out_dir.mkdir(parents=True, exist_ok=True)
    name = f"{saturday.isoformat()}-ski-weekend"
    img = render(rows, saturday, sunday, cfg.get("forecast", {}).get("site_label", site.split("//")[-1]), out_dir / f"{name}.jpg")
    text = caption(rows, saturday, sunday, site, cfg["queue"])
    (out_dir / f"{name}.txt").write_text(text + "\n", encoding="utf-8")
    log.info("Draft: %s", name)
    if trial:
        print(text)
    else:
        state["drafts"][key] = {"name": name, "created": now.isoformat(), "issue": None, "title": f"Уикенд на ски, {dates(saturday, sunday)}"}
        _save(state, now)
    return img

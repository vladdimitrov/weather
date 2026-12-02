"""The two jobs: daily forecast post and the media queue post."""
import json
import logging
import re
import shutil
from datetime import datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

from PIL import Image

from . import channels
from .config import ROOT
from .hosting import Hosting
from .meta_api import MetaClient
from .utm import for_network, tagged
from .render import build_caption, render_forecast
from .weather import fetch_forecast, sample_forecast

log = logging.getLogger(__name__)

IMAGE_EXT = {".jpg", ".jpeg", ".png", ".webp"}
VIDEO_EXT = {".mp4", ".mov"}


def make_client(cfg):
    m = cfg["meta"]
    return MetaClient(m["page_id"], m["page_access_token"], m.get("ig_user_id"), m.get("graph_version", "v23.0"))


def _targets(cfg):
    m = cfg["meta"]
    return m.get("post_to_facebook", True), m.get("post_to_instagram", True)


# ---------------- forecast ----------------
FORECAST_STATE = ROOT / "state" / "forecast-channels.json"   # {day: {"channels": {name: id}}}, committed by the workflow


def forecast_channels(cfg):
    """The channels the forecast goes to: those with tokens, unless `channels: {forecast: false}`."""
    if not (cfg.get("channels") or {}).get("forecast", True):
        return []
    return channels.enabled()


def _channel_state():
    try:
        return json.loads(FORECAST_STATE.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def _send_to_channels(cfg, day, img_path, caption, url, force):
    """Posts to the channels the day's forecast has not reached yet and records each one, like the queue does
    with done["channels"], so a retry sends only to the missing ones. Never raises."""
    try:
        state = _channel_state()
        sent = state.setdefault(day.isoformat(), {}).setdefault("channels", {})
        todo = [c for c in forecast_channels(cfg) if force or c not in sent]
        if not todo:
            return
        done = channels.send(img_path, caption, url, skip=[c for c in channels.enabled() if c not in todo])
        sent.update(done)
        keep = day - timedelta(days=14)
        state = {d: v for d, v in state.items() if d >= keep.isoformat()}
        FORECAST_STATE.parent.mkdir(parents=True, exist_ok=True)
        FORECAST_STATE.write_text(json.dumps(state, ensure_ascii=False, indent=1, sort_keys=True) + "\n", encoding="utf-8")
        missing = [c for c in todo if c not in done]
        if missing:
            log.warning("The forecast did not reach: %s (the next run sends only there)", ", ".join(missing))
    except Exception as error:  # the channels must never stop the Facebook/Instagram post
        log.warning("Channels step failed: %s", error)


def run_forecast(cfg, dry_run=False, sample=False, tomorrow=False, force=False):
    tz = ZoneInfo(cfg["timezone"])
    offset = 1 if tomorrow else 0
    day = (datetime.now(tz) + timedelta(days=offset)).date()
    fc_cfg = cfg.get("forecast", {})
    cities = cfg["cities"]

    host = Hosting(cfg.get("hosting", {}))
    # once a day: the run can start twice (GitHub schedule + an outside trigger, or a manual run)
    published_url = None if dry_run or force else host.find_published(f"-forecast-{day.isoformat()}.jpg")
    channels_only = False
    if published_url:
        # Facebook/Instagram are done; the channels may still be missing (one failed, or was added later)
        sent = _channel_state().get(day.isoformat(), {}).get("channels", {})
        if all(c in sent for c in forecast_channels(cfg)):
            log.info("The forecast for %s is already published – nothing to do (use --force to post again).", day)
            return None
        log.info("The forecast for %s is published; sending it to the missing channels only.", day)
        channels_only = True

    forecasts = sample_forecast(cities) if sample else fetch_forecast(cities, cfg["timezone"], offset)
    site_url = cfg["site_url"].rstrip("/")
    img_path = Path(cfg["output_dir"]) / f"forecast-{day.isoformat()}.jpg"
    render_forecast(forecasts, day, fc_cfg.get("site_label", site_url.split("//")[-1]), img_path,
                    title=fc_cfg.get("title", "ВРЕМЕТО В БЪЛГАРИЯ"))
    link = tagged(site_url + fc_cfg.get("link_path", "/"), "forecast")
    caption = build_caption(forecasts, day, link, fc_cfg.get("hashtags", ""), fc_cfg.get("caption_template", ""))
    log.info("Forecast image: %s", img_path)

    if dry_run:
        print(caption)
        return img_path

    if channels_only:
        _send_to_channels(cfg, day, img_path, caption, published_url, force)
        return img_path

    client = make_client(cfg)
    to_fb, to_ig = _targets(cfg)
    url = None
    if to_ig or host.enabled:
        # published first: it also marks the day as done, so a retry never posts twice
        url = host.publish(img_path, f"{datetime.now(tz).strftime('%Y%m%d-%H%M%S')}-{img_path.name}")
    if to_fb:
        log.info("Facebook post id: %s", client.fb_photo(img_path, for_network(caption, "facebook")))
    if to_ig:
        log.info("Instagram media id: %s", client.ig_image(url, for_network(caption, "instagram")))
    # Telegram/Viber last: a failing channel is logged and never touches the posts above
    _send_to_channels(cfg, day, img_path, caption, url, force)
    return img_path


# ---------------- queue ----------------
def _caption_from_name(item: Path) -> str:
    """'003-Залез над Витоша.jpg' -> 'Залез над Витоша' (number prefix and _ - separators removed)."""
    name = re.sub(r"^[\d\s._-]+", "", item.stem)
    name = re.sub(r"[_]+", " ", name).strip(" -")
    if re.match(r"(?i)(img|dsc|dscn|dcim|pxl|vid|mvimg|photo|screenshot|whatsapp|signal|received)\b", name):
        return ""  # camera / phone default names are not captions
    return name if re.search(r"[^\W\d_]{2,}", name) else ""


def _caption_for(item: Path, qcfg):
    """Caption = text from <name>.txt, or else from the file name, then the default line and hashtags."""
    txt = item.with_suffix(".txt")
    if txt.exists():
        text = txt.read_text(encoding="utf-8-sig").strip()
    else:
        text = _caption_from_name(item)
    default = qcfg.get("default_caption", "")
    if default and default not in text:
        text = f"{text}\n\n{default}" if text else default
    tags = qcfg.get("hashtags", "")
    return f"{text}\n\n{tags}".strip() if tags and tags not in text else text


def _next_item(qdir: Path):
    items = sorted(p for p in qdir.iterdir()
                   if p.is_file() and p.suffix.lower() in IMAGE_EXT | VIDEO_EXT and not p.name.startswith("."))
    return items[0] if items else None


def _as_jpeg(item: Path, out_dir: Path) -> Path:
    """Instagram accepts only JPEG images."""
    if item.suffix.lower() in (".jpg", ".jpeg"):
        return item
    out = out_dir / (item.stem + ".jpg")
    Image.open(item).convert("RGB").save(out, "JPEG", quality=92)
    return out


def _queue_to_channels(cfg, now=None):
    """Whether a queue picture goes to the channels too (config `channels.queue`, default "evening")."""
    mode = (cfg.get("channels") or {}).get("queue", "evening")
    if mode == "evening":
        now = now or datetime.now(ZoneInfo(cfg.get("timezone", "Europe/Sofia")))
        return now.hour >= 15
    return bool(mode)


def run_queue(cfg, dry_run=False, force=False):
    qcfg = cfg["queue"]
    qdir = Path(qcfg["dir"])
    qdir.mkdir(parents=True, exist_ok=True)
    posted_dir = qdir / "posted"
    state_file = qdir / ".state.json"
    state = json.loads(state_file.read_text()) if state_file.exists() else {}

    last = state.get("_last_posted")
    gap = float(qcfg.get("min_gap_minutes", 90))
    if not dry_run and not force and last:
        since = (datetime.now(ZoneInfo("UTC")) - datetime.fromisoformat(last)).total_seconds() / 60
        if since < gap:
            log.info("Last queue post was %.0f min ago (< %.0f) – skipping this run.", since, gap)
            return None

    item = _next_item(qdir)
    if not item:
        log.info("Queue is empty: %s", qdir)
        return None
    is_video = item.suffix.lower() in VIDEO_EXT
    caption = _caption_for(item, qcfg)
    log.info("Next in queue: %s (%s)", item.name, "video" if is_video else "image")
    if dry_run:
        print(caption)
        return item

    client, host = make_client(cfg), Hosting(cfg.get("hosting", {}))
    to_fb, to_ig = _targets(cfg)
    done = state.setdefault(item.name, {})

    def save():
        state_file.write_text(json.dumps(state, ensure_ascii=False, indent=1))

    # Each platform is recorded separately, so a retry never double-posts the one that already succeeded.
    if to_fb and "facebook" not in done:
        fb_caption = for_network(caption, "facebook")
        done["facebook"] = client.fb_video(item, fb_caption) if is_video else client.fb_photo(item, fb_caption)
        save()
        log.info("Facebook: %s", done["facebook"])
    if to_ig and "instagram" not in done:
        src = item if is_video else _as_jpeg(item, Path(cfg["output_dir"]))
        stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
        url = host.publish(src, f"{stamp}-{src.name}")
        ig_caption = for_network(caption, "instagram")
        done["instagram"] = client.ig_reel(url, ig_caption) if is_video else client.ig_image(url, ig_caption)
        save()
        log.info("Instagram: %s", done["instagram"])
    # The Telegram/Viber channels get approved warning drafts (name "...-warning-...") always, and the other
    # pictures by `channels: {queue: ...}` (evening: only the run after 15:00 Sofia time, so one a day; true: every
    # one; false: none). Videos stay on Facebook/Instagram. Recorded like the platforms: a retry never posts twice.
    if not is_video and channels.enabled() and ("-warning-" in item.name or _queue_to_channels(cfg)):
        sent = done.setdefault("channels", {})
        url = None
        if "viber" in channels.enabled() and "viber" not in sent and host.enabled:
            src = _as_jpeg(item, Path(cfg["output_dir"]))
            url = host.publish(src, f"{datetime.now().strftime('%Y%m%d-%H%M%S')}-ch-{src.name}")
        sent.update(channels.send(item, caption, url, skip=sent))
        save()

    posted_dir.mkdir(exist_ok=True)
    prefix = datetime.now().strftime("%Y-%m-%d_")
    for f in (item, item.with_suffix(".txt")):
        if f.exists():
            shutil.move(str(f), posted_dir / (prefix + f.name))
    state.pop(item.name, None)
    state["_last_posted"] = datetime.now(ZoneInfo("UTC")).isoformat()
    save()
    return item

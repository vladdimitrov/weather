from datetime import date, datetime

from PIL import Image

from wp_social import alerts_render, photos, render
from wp_social.weather import CityForecast


def test_forecast_photo_by_season_and_sky():
    assert photos.forecast_photo(["snow"] * 5 + ["cloud"] * 3, 12) == "ski"
    assert photos.forecast_photo(["cloud"] * 6 + ["sun"] * 2, 12) == "cloud"
    assert photos.forecast_photo(["sun"] * 6 + ["rain"] * 2, 7) == "sea"
    assert photos.forecast_photo(["rain"] * 6 + ["sun"] * 2, 7) == "earth"


def test_every_picture_fills_the_card():
    for name in photos.CROPS:
        im = photos.background(name)
        assert im is not None and im.size == (1080, 1350)


def test_cards_with_pictures(tmp_path):
    fc = [CityForecast("София", 4, -3, 3, 20), CityForecast("Банско", 1, -8, 71, 60)]
    render.render_forecast(fc, date(2026, 12, 16), "weatherpulse.eu", tmp_path / "f.jpg")
    alerts_render.render_full_moon(datetime(2026, 12, 24, 3, 28), True, "weatherpulse.eu", tmp_path / "m.jpg")
    for f in ("f.jpg", "m.jpg"):
        assert Image.open(tmp_path / f).size == (1080, 1350)


def test_missing_picture_keeps_the_drawn_card(tmp_path, monkeypatch):
    monkeypatch.setattr(photos, "DIR", tmp_path / "none")
    assert photos.background("moon") is None
    alerts_render.render_full_moon(datetime(2026, 12, 24, 3, 28), False, "weatherpulse.eu", tmp_path / "m.jpg")
    assert (tmp_path / "m.jpg").exists()

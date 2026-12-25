"""The daily post "Небето днес"."""
from datetime import date

import numpy as np

from wp_social import sky

MOON = {"day": "2027-01-10", "phase": "Растящ сърп", "phaseTime": None, "percent": 8, "angle": 33.0, "rise": "09:20", "set": "19:40",
        "fullDay": "2027-01-22", "fullDays": 12}
SLOTS = [("02:00", "05:00", 2.0), ("05:00", "08:00", 5.33)]


def test_moon_of_the_site():
    moon = sky.moon_today(date(2027, 1, 22))
    assert (moon["phase"], moon["phaseTime"], moon["percent"]) == ("Пълнолуние", "14:17", 100)
    assert sky.moon_today(date(2026, 12, 30))["rise"] is None  # a day without a moonrise


def test_lit_side():
    def halves(angle):
        a = np.asarray(sky.lit_disc(60, 1, angle))[..., :3].mean(-1)
        return a[:, :60].mean(), a[:, 60:].mean()
    left, right = halves(90)
    assert right > 3 * left   # waxing: the right half
    left, right = halves(270)
    assert left > 3 * right


def test_caption():
    text = sky.build_sky_caption(date(2027, 1, 10), MOON, SLOTS, "https://weatherpulse.eu", "#x")
    assert "Растящ сърп, осветена 8 %. В София изгрява в 09:20 и залязва в 19:40 ч." in text
    assert "До пълнолуние: 12 дни." in text and "Kp до 5" in text and "/luna/2027/yanuari/" in text
    assert text.count("utm_campaign=sky") == 2
    assert "Kp" not in sky.build_sky_caption(date(2027, 1, 10), MOON, [], "https://weatherpulse.eu", "#x")


def test_card(tmp_path):
    assert sky.render_sky(date(2027, 1, 10), MOON, SLOTS, "weatherpulse.eu", tmp_path / "a.jpg").exists()
    assert sky.render_sky(date(2027, 1, 10), {**MOON, "rise": None}, [], "weatherpulse.eu", tmp_path / "b.jpg").exists()

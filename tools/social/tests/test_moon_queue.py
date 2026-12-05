"""Moon phases from the site's calendar and the queue pictures in the channels."""
from datetime import datetime
from zoneinfo import ZoneInfo

from wp_social import alerts, jobs

TZ = ZoneInfo("Europe/Sofia")


def test_wanted_phases():
    assert alerts._wanted_phases({}) == {"full", "new", "first", "last"}
    assert alerts._wanted_phases({"full_moon": False}) == {"new", "first", "last"}
    assert alerts._wanted_phases({"moon_phases": ["full", "new"]}) == {"full", "new"}


def test_phase_names_keep_full_moon_file():
    # a full Moon posted before this change is not posted again
    assert alerts.PHASE_FILE["full"] == "fullmoon"


def test_queue_to_channels():
    evening, noon = datetime(2026, 12, 2, 18, 29, tzinfo=TZ), datetime(2026, 12, 2, 12, 29, tzinfo=TZ)
    assert jobs._queue_to_channels({}, evening) and not jobs._queue_to_channels({}, noon)
    assert jobs._queue_to_channels({"channels": {"queue": True}}, noon)
    assert not jobs._queue_to_channels({"channels": {"queue": False}}, evening)


def test_storm_card_word_follows_the_run(tmp_path, monkeypatch):
    # the morning run ("днес") must not draw "УТРЕ" on the card (5 Dec 2026)
    from datetime import date
    from wp_social import alerts_render
    drawn = []
    real = alerts_render._text
    monkeypatch.setattr(alerts_render, "_text", lambda d, xy, text, *a: (drawn.append(text), real(d, xy, text, *a)))
    slots = [("17:00", "20:00", 5.0)]
    alerts_render.render_storm(date(2026, 12, 5), slots, 5.0, "Слаба магнитна буря", "G1", "weatherpulse.eu",
                               tmp_path / "today.jpg", "днес")
    alerts_render.render_storm(date(2026, 12, 5), slots, 5.0, "Слаба магнитна буря", "G1", "weatherpulse.eu",
                               tmp_path / "tomorrow.jpg")
    assert "МАГНИТНА БУРЯ ДНЕС" in drawn and "МАГНИТНА БУРЯ УТРЕ" in drawn

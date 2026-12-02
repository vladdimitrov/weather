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

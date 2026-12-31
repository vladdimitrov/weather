"""The weekend draft: the dates, snow or rain on the pistes, and that a trial writes no draft."""
import sys
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from wp_social import ski_weekend as ski  # noqa: E402


def test_weekend():
    for today in (date(2026, 12, 31), date(2027, 1, 1)):
        assert ski.weekend(today) == (date(2027, 1, 1), date(2027, 1, 2), date(2027, 1, 3))
    assert ski.weekend(date(2027, 1, 2))[1] == date(2027, 1, 9)
    assert ski.weekend(date(2027, 1, 3))[1] == date(2027, 1, 9)
    assert ski.dates(date(2027, 1, 30), date(2027, 1, 31)) == "30–31 януари"
    assert ski.dates(date(2027, 2, 27), date(2027, 2, 28)) == "27–28 февруари"
    assert ski.dates(date(2027, 7, 31), date(2027, 8, 1)) == "31 юли – 1 август"


def test_kind():
    assert ski.kind(63, 10, 7) == ("snow", "Сняг")
    assert ski.kind(73, 10, 2) == ("snow", "Сняг и дъжд")
    assert ski.kind(73, 5, 0) == ("rain", "Дъжд")
    assert ski.kind(61, 0.1, 0) == ("cloud", "Облачно")
    assert ski.kind(0, 0, 0) == ("sun", "Ясно")


def test_snow_is_friday_to_sunday():
    today = date(2026, 12, 31)
    data = ski.sample(today)
    data[0]["daily"]["snowfall_sum"] = [50, 1, 2, 3, 50, 50, 50, 50, 50]
    rows = ski.read(data, today)
    assert [cm for _, _, cm in rows] == [6, 12, 0]


def test_trial_writes_no_draft(tmp_path, monkeypatch):
    monkeypatch.setattr(ski, "_save", lambda *a: (_ for _ in ()).throw(AssertionError("state written")))
    cfg = {"timezone": "Europe/Sofia", "site_url": "https://weatherpulse.eu", "output_dir": str(tmp_path / "out"),
           "queue": {"dir": str(tmp_path / "queue")}}
    img = ski.run_ski_weekend(cfg, use_sample=True)
    assert img.exists() and not (tmp_path / "queue").exists()
    assert "utm_campaign=ski-weekend" in img.with_suffix(".txt").read_text(encoding="utf-8")

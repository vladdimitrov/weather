"""The one-time webhook of the Viber channel (no internet: the tunnel and Viber are replaced)."""
import sys
from pathlib import Path

import pytest
import requests

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from wp_social import viber_webhook  # noqa: E402


class Process:
    ended = False

    def terminate(self):
        self.ended = True


def run(monkeypatch, answers):
    """register() with Viber's answers in order. Returns (calls to Viber, process)."""
    real, calls, process = requests.post, [], Process()
    monkeypatch.setenv("WP_VIBER_TOKEN", "v")
    monkeypatch.setattr("time.sleep", lambda s: None)

    class Answer:
        status_code = 200

        def __init__(self, body):
            self.body = body

        def json(self):
            return self.body

    def post(url, **kw):
        if "chatapi.viber.com" not in url:
            return real(url, **kw)  # the small server itself
        # Viber calls the address while it registers it
        assert real(kw["json"]["url"], json={"event": "webhook"}, timeout=5).status_code == 200
        calls.append((url, kw))
        return Answer(answers[len(calls) - 1])

    monkeypatch.setattr(requests, "post", post)
    try:
        viber_webhook.register(open_tunnel=lambda port: (process, f"http://127.0.0.1:{port}"))
        return calls, process, None
    except RuntimeError as error:
        return calls, process, str(error)


OK = {"status": 0, "status_message": "ok"}
BAD = {"status": 1, "status_message": "invalidUrl"}


def test_registers_an_address_that_answers_and_closes_the_tunnel(monkeypatch):
    calls, process, error = run(monkeypatch, [OK])
    assert error is None and process.ended
    assert [c[0] for c in calls] == ["https://chatapi.viber.com/pa/set_webhook"]  # nothing is posted
    assert calls[0][1]["headers"] == {"X-Viber-Auth-Token": "v"}


def test_tries_again_then_gives_vibers_message(monkeypatch):
    calls, _, error = run(monkeypatch, [BAD, OK])
    assert error is None and len(calls) == 2


def test_failure_is_an_error_and_the_tunnel_is_closed(monkeypatch):
    calls, process, error = run(monkeypatch, [BAD, BAD, BAD])
    assert "invalidUrl" in error and len(calls) == 3 and process.ended


@pytest.mark.parametrize("line,address", [
    ("INF |  https://calm-blue-sky.trycloudflare.com  |", "https://calm-blue-sky.trycloudflare.com"),
    ("INF Requesting new quick Tunnel on trycloudflare.com...", None)])
def test_address_in_the_log(line, address):
    match = viber_webhook.ADDRESS.search(line)
    assert (match.group(0) if match else None) == address

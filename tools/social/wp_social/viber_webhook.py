"""One-time setup of the Viber channel: python main.py channels --viber-webhook (workflow "Social posts", job viber-webhook).

Viber refuses every post ("webhookNotSet") until the channel has a webhook: a public https address that answers a POST
with 200 at the moment it is registered. GitHub Pages answers a POST with 405, so the address is a temporary one: a tiny
server on this machine behind a Cloudflare quick tunnel, closed after the registration. Viber sends no callback for the
posts of a channel, so nothing has to listen later. Nothing is posted here and nothing that Viber sends is kept.
If the posts ever fail with webhookNotSet again, run it again."""
import http.server
import logging
import re
import subprocess
import threading
import time

import requests

from .channels import _viber

log = logging.getLogger(__name__)

# cloudflared 2026.12.2, pinned by digest: the machine that runs it has the token of the channel
IMAGE = "cloudflare/cloudflared@sha256:1984c699f48667554b8249e4f4953bf3d217ec20a9f6974a3770fb79712087e4"
ADDRESS = re.compile(r"https://[a-z0-9-]+\.trycloudflare\.com")


class Ok(http.server.BaseHTTPRequestHandler):
    """Answers 200 to everything; the body is read and dropped."""

    def _ok(self):
        self.rfile.read(int(self.headers.get("Content-Length") or 0))
        self.send_response(200)
        self.send_header("Content-Length", "0")
        self.end_headers()

    do_GET = do_POST = do_HEAD = _ok

    def log_message(self, *args):
        pass


def tunnel(port, wait=60):
    """Starts the tunnel to the port. Returns (process, address)."""
    process = subprocess.Popen(
        ["docker", "run", "--rm", "--network", "host", IMAGE, "tunnel", "--no-autoupdate", "--url", f"http://127.0.0.1:{port}"],
        stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    found, ready = [], threading.Event()

    def read():  # to the end: a full pipe would stop the tunnel
        for line in process.stdout:
            match = ADDRESS.search(line)
            if match and not found and "api.trycloudflare.com" not in line:
                found.append(match.group(0))
                ready.set()
        ready.set()

    threading.Thread(target=read, daemon=True).start()
    ready.wait(wait)
    if not found:
        process.terminate()
        raise RuntimeError("The tunnel gave no address")
    return process, found[0]


def wait_public(url, tries=30, pause=3):
    for _ in range(tries):
        try:
            if requests.post(url, json={}, timeout=10).status_code == 200:
                return
        except requests.RequestException:
            pass
        time.sleep(pause)
    raise RuntimeError("The temporary address does not answer from outside")


def register(open_tunnel=tunnel, tries=3, pause=10):
    """Registers the webhook. Raises RuntimeError with Viber's own message when it does not work."""
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Ok)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    process = None
    try:
        process, url = open_tunnel(server.server_address[1])
        wait_public(url)
        for left in range(tries - 1, -1, -1):
            try:
                _viber("set_webhook", {"url": url})
                log.info("Viber: the webhook is set, the channel accepts posts")
                return
            except RuntimeError as error:
                if not left:
                    raise
                log.warning("%s; again in %s s", error, pause)
                time.sleep(pause)
    finally:
        if process:
            process.terminate()
        server.shutdown()
        server.server_close()

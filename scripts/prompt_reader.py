"""Handle a single explicit copy action in the local gallery, without persisting responses."""
from html.parser import HTMLParser
from http.client import HTTPException
import json
from pathlib import Path
from threading import Lock
from urllib.request import HTTPRedirectHandler, Request, build_opener


def _entries():
    source = Path(__file__).resolve().parents[1] / "docs" / "prompt-motion.json"
    data = json.loads(source.read_text("utf-8"))
    return {"/prompt/" + row["slug"]: "https://prompt-motion.com/" + row["slug"]
            for row in data["cases"] if "prompt" in row["types"]}


PAGES = _entries()
SINGLE = Lock()
LIMIT = 5 * 1024 * 1024


class PromptText(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.level = 0
        self.container = None
        self.parts = []
        self.done = False

    def handle_starttag(self, tag, attrs):
        if self.done:
            return
        if not self.level and dict(attrs).get("id") == "entry-prompt":
            self.container = tag
        if tag == self.container:
            self.level += 1
        elif self.level and tag == "br":
            self.parts.append("\n")

    def handle_endtag(self, tag):
        if self.level and tag == self.container:
            self.level -= 1
            if not self.level:
                self.done = True

    def handle_data(self, text):
        if self.level:
            self.parts.append(text)

    def result(self):
        text = "".join(self.parts)
        if not self.done or not text.strip() or len(text) > 250000:
            raise ValueError("No complete prompt in the source")
        return text


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def read_one(url):
    req = Request(url, headers={"Accept": "text/html", "User-Agent": "NantianVideoSkills/1.2 (local reader)"})
    parser = PromptText()
    with build_opener(NoRedirect).open(req, timeout=12) as response:
        if response.status != 200 or response.headers.get_content_type() != "text/html":
            raise ValueError("Expected a public HTML page")
        data = response.read(LIMIT + 1)
        if len(data) > LIMIT:
            raise ValueError("Page too large")
        parser.feed(data.decode("utf-8"))
        parser.close()
    return parser.result()


def serve_prompt(handler):
    """Only accept same-origin browser actions against a known public entry."""
    handler.close_connection = True
    address, port = handler.server.server_address[:2]
    hosts = {f"{address}:{port}"}
    if address == "127.0.0.1":
        hosts.add(f"localhost:{port}")
    headers = handler.headers
    host = headers.get("Host")
    if (host not in hosts or headers.get("Origin") != "http://" + host
            or headers.get("X-Yingxuan-Reader") != "1" or headers.get("Content-Length", "0") != "0"
            or headers.get("Transfer-Encoding")):
        return handler.send_error(403)
    url = PAGES.get(handler.path)
    if url is None:
        return handler.send_error(404)
    if not SINGLE.acquire(blocking=False):
        return handler.send_error(429)
    try:
        try:
            data = read_one(url).encode("utf-8")
        except (OSError, ValueError, HTTPException):
            return handler.send_error(502, "Prompt unavailable")
        handler.send_response(200)
        handler.send_header("Content-Type", "text/plain; charset=utf-8")
        handler.send_header("Content-Length", str(len(data)))
        handler.send_header("Cache-Control", "no-store")
        handler.send_header("X-Content-Type-Options", "nosniff")
        handler.end_headers()
        handler.wfile.write(data)
    except OSError:
        pass
    finally:
        SINGLE.release()

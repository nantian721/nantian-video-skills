"""Nantian video skill gallery. Browse or search using only the Python standard library."""
import argparse
import hashlib
import json
import re
import sys
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlencode, urlsplit
from urllib.request import ProxyHandler, build_opener

ROOT = Path(__file__).resolve().parents[1] / "docs"
HOME = "https://nantian721.github.io/nantian-video-skills/"
HOST = "127.0.0.1"
PORT = 7627
TYPES = ("all", "video", "gif", "bench", "link")
MIME = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".webp": "image/webp",
        ".gif": "image/gif", ".mp4": "video/mp4", ".webm": "video/webm"}


def catalog():
    return json.loads((ROOT / "library.json").read_text(encoding="utf-8"))


def matches(clip, kind):
    if kind == "all":
        return clip["type"] != "link"
    if kind == "bench":
        return clip["source"] == "benchmark"
    return clip["type"] == kind and clip["source"] != "benchmark"


def search(data, kind="all", category="", query=""):
    categories = {c["key"]: c["name"] for c in data["categories"]}
    terms = query.casefold().split()
    for row in data["rows"]:
        if category and row["kind"] != category:
            continue
        clips = [m for m in row["clips"] if matches(m, kind)]
        if not clips:
            continue
        label = categories[row["kind"]]
        text = " ".join([row["id"], label, row["desc"], row["language"]] +
                        [m["title"] for m in row["clips"]]).casefold()
        if not all(term in text for term in terms):
            continue
        yield {"number": row["number"], "id": row["id"], "category": label,
               "about": row["desc"], "project": row["url"], "license": row["license"],
               "catalog_label": row["security"], "preview": HOME + "#project-" + str(row["number"]),
               "samples": [{k: m[k] for k in ("title", "source", "original")} for m in clips]}


def file_digest(path):
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def prepare(data, media_dir=None):
    # Serve an explicit file map. Optional local copies must match the reviewed bytes.
    fixed = ("index.html", "appicon.svg", "assets/gallery.css", "assets/gallery.js")
    files = {"/" + name: ROOT / name for name in fixed}
    files["/"] = files["/index.html"]
    verified = {}
    for row in data["rows"]:
        for clip in row["clips"]:
            if clip["type"] == "link":
                continue
            poster = clip["poster"]
            if not re.fullmatch(r"cover/[A-Za-z0-9_.-]+\.webp", poster):
                raise ValueError("Unexpected cover path")
            files["/" + poster] = ROOT / poster
            key = clip["asset"]
            if not media_dir or not re.fullmatch(r"[A-Za-z0-9_.-]+\.(mp4|gif|webp|webm)", key):
                continue
            asset = media_dir / key
            if not asset.is_file() or asset.resolve().parent != media_dir:
                continue
            if key not in verified:
                verified[key] = file_digest(asset)
            if verified[key] != clip["sha256"]:
                continue
            local = "sample/" + key
            files["/" + local] = asset
            clip["cached"] = local
            if clip.pop("compatibility", None) == "hevc":
                clip["codec"] = "h264"
    body = json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    marker = b"nantian-video-skills/" + hashlib.sha256(body).hexdigest().encode("ascii")
    return files, {"/library.json": body, "/health": marker}


def byte_range(raw, size):
    if not raw:
        return 0, size - 1
    match = re.fullmatch(r"bytes=(\d{0,19})-(\d{0,19})", raw)
    if not match or not any(match.groups()):
        raise ValueError("Invalid range")
    left, right = match.groups()
    a = int(left) if left else max(0, size - int(right))
    b = min(int(right), size - 1) if right and left else size - 1
    if a > b:
        raise ValueError("Out of range")
    return a, b


class GalleryHandler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_HEAD(self):
        self.do_GET()

    def do_GET(self):
        try:
            self.connection.settimeout(20)
            port = self.server.server_address[1]
            if self.headers.get("Host", "") not in (f"{HOST}:{port}", f"localhost:{port}"):
                return self.send_error(403)
            path = urlsplit(self.path).path
            if path in self.server.buffers:
                data = self.server.buffers[path]
                self.send_response(200)
                self.send_header("Content-Type", "application/json" if path.endswith("json") else "text/plain")
                self.send_header("Cache-Control", "no-store")
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                if self.command == "GET":
                    self.wfile.write(data)
                return
            file = self.server.files.get(path)
            if file is None or not file.is_file():
                return self.send_error(404)
            size = file.stat().st_size
            partial = self.headers.get("Range")
            try:
                a, b = byte_range(partial, size)
            except ValueError:
                self.send_response(416)
                self.send_header("Content-Range", f"bytes */{size}")
                self.end_headers()
                return
            self.send_response(206 if partial else 200)
            if partial:
                self.send_header("Content-Range", f"bytes {a}-{b}/{size}")
            self.send_header("Content-Type", MIME[file.suffix])
            self.send_header("Content-Length", str(b - a + 1))
            self.send_header("Accept-Ranges", "bytes")
            self.send_header("Cache-Control", "no-cache")
            self.send_header("Referrer-Policy", "no-referrer")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("Content-Security-Policy", "default-src 'self'; img-src 'self' https: data:; "
                             "media-src 'self' https:; style-src 'self' 'unsafe-inline'; "
                             "frame-ancestors 'none'; object-src 'none'; base-uri 'none'")
            self.end_headers()
            if self.command == "GET":
                with file.open("rb") as stream:
                    stream.seek(a)
                    remain = b - a + 1
                    while remain:
                        buf = stream.read(min(128 * 1024, remain))
                        if not buf:
                            break
                        self.wfile.write(buf)
                        remain -= len(buf)
        except (OSError, ValueError):
            self.close_connection = True


def running(port, marker):
    if not port:
        return False
    try:
        with build_opener(ProxyHandler({})).open(f"http://{HOST}:{port}/health", timeout=1) as response:
            return response.read(120) == marker
    except OSError:
        return False


def serve(args, data):
    media_dir = args.media_dir.resolve() if args.media_dir else None
    if media_dir and not media_dir.is_dir():
        raise SystemExit("Media folder does not exist")
    files, bodies = prepare(data, media_dir)
    port = args.port
    server = None
    if not running(port, bodies["/health"]):
        try:
            server = ThreadingHTTPServer((HOST, port), GalleryHandler)
        except OSError:
            server = ThreadingHTTPServer((HOST, 0), GalleryHandler)
        server.files, server.buffers = files, bodies
        port = server.server_address[1]
    params = urlencode({k: v for k, v in (("cat", args.category), ("q", args.search)) if v})
    url = f"http://{HOST}:{port}/" + ("?" + params if params else "")
    if args.project:
        url = f"http://{HOST}:{port}/#project-{args.project}"
    elif args.type != "all":
        url += "#" + args.type
    print(url, flush=True)
    if args.open:
        webbrowser.open(url)
    if server:
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
        finally:
            server.server_close()


def main():
    data = catalog()
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--open", action="store_true", help="Open the gallery in a browser")
    parser.add_argument("--port", type=int, default=PORT, help="Loopback port, 0 selects an available port")
    parser.add_argument("--media-dir", type=Path, help="Optional folder of previously verified sample files")
    parser.add_argument("--type", choices=TYPES, default="all")
    parser.add_argument("--category", choices=[c["key"] for c in data["categories"]], default="")
    parser.add_argument("--search", default="", help="Match every keyword, separated by spaces")
    parser.add_argument("--project", type=int, help="Open a specific catalog number")
    parser.add_argument("--list", action="store_true", help="Print matching rows instead of starting a server")
    parser.add_argument("--json", action="store_true", help="Machine-readable listing")
    parser.add_argument("--limit", type=int, default=0, help="Maximum rows to print, 0 means all")
    args = parser.parse_args()
    if args.limit < 0 or not 0 <= args.port <= 65535:
        parser.error("Invalid limit or port")
    if args.project is not None and not any(r["number"] == args.project and r["clips"] for r in data["rows"]):
        parser.error("No sample for that project number")
    if args.list or args.json:
        rows = list(search(data, args.type, args.category, args.search))
        if args.project:
            rows = [row for row in rows if row["number"] == args.project]
        rows = rows[:args.limit or None]
        if args.json:
            print(json.dumps(rows, ensure_ascii=False, indent=2))
        else:
            for row in rows:
                print(f"{row['number']:>3}  {row['id']}  {row['category']}  {row['preview']}")
        return
    serve(args, data)


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    main()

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

if __package__:
    from .prompt_reader import serve_prompt
else:
    from prompt_reader import serve_prompt

ROOT = Path(__file__).resolve().parents[1] / "docs"
HOME = "https://nantian721.github.io/nantian-video-skills/"
HOST = "127.0.0.1"
PORT = 7627
TYPES = ("all", "video", "gif", "bench", "link")
PM_MODE = "prompt-motion"
MOTION = json.loads((ROOT / "prompt-motion.json").read_text(encoding="utf-8"))


def motion_selector(tag=None, model=None, kind=None, slug=None, query="", play="all", category=""):
    """Find native cases and their individually reviewed skill references."""
    filters = dict(MOTION["defaults"])
    if play not in ("all", "inline", "outside"):
        raise ValueError("Unknown playback mode")
    if kind == "skill" or query or play != "all" or category:
        filters.update(tag="all", model="all")
    for key, value, choices in (("tag", tag, "tags"), ("model", model, "models"), ("type", kind, "types")):
        if value is not None:
            if value != "all" and value not in dict(MOTION[choices]):
                raise ValueError("Unknown motion filter")
            filters[key] = value
    params = urlencode([(k, filters[k]) for k in ("type", "tag", "model") if filters[k] != "all"])
    suffix = "?" + params if params else ""
    route = PM_MODE + (suffix or "?all")
    if play != "all":
        route = PM_MODE + "?" + ((params + "&") if params else "") + "play=" + play
    if slug:
        if not re.fullmatch(r"[a-z0-9][a-z0-9_-]{0,92}-[a-f0-9]{6,10}", slug):
            raise ValueError("Use a Prompt Motion case slug, such as twoclipping-5cba86")
        suffix, route = slug, PM_MODE + "/" + slug
    found = []
    for row in MOTION["skills"]:
        if slug:
            if row["slug"] != slug:
                continue
        else:
            if filters["tag"] != "all" and filters["tag"] not in row["tags"]:
                continue
            if filters["model"] not in ("all", row["model"]):
                continue
            if filters["type"] != "all" and filters["type"] not in row["types"]:
                continue
        words = " ".join([row["title"], row["repo"], row["name"], row["author"], row["about"]]
                         + row["tags"] + [dict(MOTION["tags"])[k] for k in row["tags"]]).casefold()
        if all(term in words for term in query.casefold().split()):
            found.append(dict(row, demo=MOTION["origin"] + row["slug"], preview=HOME + "#" + PM_MODE + "/" + row["slug"]))
    cases = []
    labels = dict(MOTION["tags"])
    linked = {row["slug"] for row in found}
    for row in MOTION["cases"]:
        if category and category != row["kind"]:
            continue
        if play != "all" and (play == "inline") != bool(row.get("video")):
            continue
        if slug:
            if row["slug"] != slug:
                continue
        elif (filters["tag"] not in ["all"] + row["tags"] or filters["model"] not in ("all", row["model"])
              or filters["type"] not in ["all"] + row["types"]):
            continue
        words = " ".join([row[k] for k in ("title", "brief", "slug", "handle", "model", "engine", "kind")]
                         + row["tags"] + [labels[k] for k in row["tags"]]).casefold()
        if row["slug"] in linked or all(t in words for t in query.casefold().split()):
            cases.append(dict(row, source=MOTION["origin"] + row["slug"],
                              gallery=HOME + "#" + PM_MODE + "/" + row["slug"]))
    selected = {r["slug"] for r in cases}
    if category or play != "all":
        found = [s for s in found if s["slug"] in selected]
    cases.sort(key=lambda r: not bool(r.get("video")))
    preview = HOME + ("?cat=" + category if category else "") + "#" + route
    return dict(route=route, original=MOTION["origin"] + suffix, preview=preview,
                skills=found, cases=cases)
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
    marker = b"nantian-video-skills/1.2/" + hashlib.sha256(body).hexdigest().encode("ascii")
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

    do_POST = serve_prompt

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
                self.send_header("X-Yingxuan-Reader", "1")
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
                             "frame-src 'none'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'")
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
    if args.type == PM_MODE:
        url = args.motion["preview"].replace(HOME, f"http://{HOST}:{port}/", 1)
    elif args.project:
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
    parser.add_argument("--type", choices=TYPES + (PM_MODE,), default="all")
    parser.add_argument("--tag", choices=["all"] + list(dict(MOTION["tags"])), help="Prompt Motion topic")
    parser.add_argument("--model", choices=["all", "claude", "chatgpt"], help="Prompt Motion model family")
    parser.add_argument("--kind", choices=["all", "skill", "prompt"], help="Prompt Motion entry type")
    parser.add_argument("--play", choices=["all", "inline", "outside"], help="Prompt Motion playback location")
    parser.add_argument("--entry", help="Prompt Motion detail page slug")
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
    if args.type == PM_MODE:
        if args.project or (args.entry and (args.category or args.play)):
            parser.error("Use --entry alone to open a specific case")
        try:
            args.motion = motion_selector(args.tag, args.model, args.kind, args.entry, args.search,
                                          args.play or 'all', args.category)
        except ValueError as err:
            parser.error(str(err))
        if args.limit:
            args.motion["skills"] = args.motion["skills"][:args.limit]
            args.motion["cases"] = args.motion["cases"][:args.limit]
        if args.list or args.json:
            if args.json:
                print(json.dumps(args.motion, ensure_ascii=False, indent=2))
            else:
                print(args.motion["preview"])
                print(args.motion["original"])
                for item in args.motion["cases"]:
                    print(item["title"], item["engine"], item["gallery"])
                for item in args.motion["skills"]:
                    print(item["name"], item["title"], item["preview"], item["entry"])
            return
        if args.search and not args.entry:
            if not args.motion["cases"]:
                parser.error("No matching case.")
            args.motion = motion_selector(slug=args.motion["cases"][0]["slug"])
        serve(args, data)
        return
    if args.tag or args.model or args.kind or args.entry or args.play:
        parser.error("Pass --type prompt-motion for these filters")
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

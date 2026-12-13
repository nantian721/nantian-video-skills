"""Offline checks for the published gallery. No external accounts or downloads."""
import json
from pathlib import Path
import threading
import unittest
from http.client import HTTPConnection
from urllib.parse import urlsplit
from scripts import gallery as g, prompt_reader
from unittest.mock import patch


class CatalogTests(unittest.TestCase):
    def test_membership(self):
        data = g.catalog()
        self.assertEqual(len(data["rows"]), 662)
        self.assertEqual(len({row["id"] for row in data["rows"]}), 662)
        self.assertEqual(len(data["categories"]), 10)
        self.assertEqual({k: len(list(g.search(data, k))) for k in g.TYPES},
                         dict(all=404, video=275, gif=137, bench=16, link=15))
        self.assertEqual(sum(not row["clips"] for row in data["rows"]), 243)
        media = {m["sha256"] for r in data["rows"] for m in r["clips"] if m["type"] != "link"}
        self.assertEqual(len(media), 479)
        for row in data["rows"]:
            for clip in row["clips"]:
                self.assertNotIn("cached", clip)
                link = urlsplit(clip["original"])
                self.assertTrue(link.scheme == "https" and link.hostname and not link.username)
                if "poster" in clip:
                    poster = (g.ROOT / clip["poster"]).resolve()
                    self.assertEqual(poster.parent, g.ROOT / "cover")
                    self.assertEqual(poster.read_bytes()[8:12], b"WEBP")

    def test_search(self):
        data = g.catalog()
        self.assertEqual({r["number"] for r in g.search(data, query="定格动画")}, {77, 584})
        self.assertEqual([r["number"] for r in g.search(data, "video", "story", "LEMO 黏土")], [77])
        self.assertTrue(all(c["source"] == "benchmark" for r in g.search(data, "bench") for c in r["samples"]))
        self.assertTrue(all(c["source"] != "benchmark" for r in g.search(data, "video") for c in r["samples"]))

    def test_motion_sources(self):
        ui = g.motion_selector()
        self.assertEqual(ui["original"], "https://prompt-motion.com/?tag=product-ui&model=claude")
        self.assertEqual(len(ui["skills"]), 4)
        all_skills = g.motion_selector(kind="skill")
        self.assertEqual(all_skills["original"], "https://prompt-motion.com/?type=skill")
        self.assertEqual(len({item["entry"] for item in all_skills["skills"]}), 6)
        for item in all_skills["skills"]:
            self.assertTrue(item["entry"].startswith("https://github.com/" + item["repo"] + "/blob/"))
            self.assertTrue(item["entry"].endswith("/SKILL.md"))
            self.assertEqual(g.motion_selector(slug=item["slug"])["preview"], item["preview"])
        self.assertEqual(g.motion_selector(query="应用操作")["skills"][0]["name"], "html-demo")
        self.assertEqual(len(g.MOTION["tags"]), 11)
        self.assertEqual(g.motion_selector(tag="phone", model="all", kind="prompt")["original"],
                         "https://prompt-motion.com/?type=prompt&tag=phone")
        self.assertEqual(g.motion_selector(tag="all", model="all")["route"], "prompt-motion?all")
        self.assertEqual(g.motion_selector(slug="twoclipping-5cba86")["skills"], [])
        with self.assertRaises(ValueError):
            g.motion_selector(slug="https://example.org/instead")
        with self.assertRaises(ValueError):
            g.motion_selector(tag="code&model=claude")

    def test_native_cases(self):
        cases = g.motion_selector(tag="all", model="all")["cases"]
        self.assertEqual(len(cases), 246)
        self.assertEqual(len({c["slug"] for c in cases}), 246)
        self.assertEqual(len({c["brief"] for c in cases}), 246)
        self.assertEqual(len({c["video"] for c in cases if "video" in c}), 126)
        self.assertEqual(sum(bool(c.get("shared")) for c in cases), 144)
        self.assertEqual(len(g.motion_selector(play="outside")["cases"]), 120)
        self.assertEqual(len(g.motion_selector(play="inline", category="promo")["cases"]), 51)
        self.assertEqual(len(g.motion_selector()["cases"]), 111)
        self.assertEqual(len(g.motion_selector(tag="product-ui", model="claude", play="inline")["cases"]), 54)
        self.assertEqual(len(prompt_reader.PAGES), 241)
        self.assertNotIn("<iframe", (g.ROOT.parent / "src/motion.jsx").read_text("utf-8"))
        kinds = {c["key"] for c in g.catalog()["categories"]}
        for c in cases:
            self.assertIn(c["kind"], kinds)
            self.assertNotIn("prompt", c)
            self.assertEqual("/prompt/" + c["slug"] in prompt_reader.PAGES, "prompt" in c["types"])
            if "video" in c:
                self.assertEqual(c["video"], "https://media.skillry.dev/opus-5-5/" + c["archive"] + "/original.mp4")
                self.assertEqual(urlsplit(c["poster"]).hostname, "media.skillry.dev")
                self.assertEqual(urlsplit(c["post"]).hostname, "x.com")

    def test_single_prompt(self):
        parser = prompt_reader.PromptText()
        parser.feed('<div>irrelevant</div><div id="entry-prompt">&lt;title&gt; A &amp; B<br>二</div>skip')
        self.assertEqual(parser.result(), "<title> A & B\n二")
        with self.assertRaises(ValueError):
            prompt_reader.PromptText().result()

    def test_local_service(self):
        server = g.ThreadingHTTPServer((g.HOST, 0), g.GalleryHandler)
        server.files, server.buffers = g.prepare(g.catalog())
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        def read(path, headers=None, method="GET"):
            conn = HTTPConnection(*server.server_address, timeout=3)
            try:
                conn.request(method, path, headers=headers or {})
                response = conn.getresponse()
                return response.status, response.read()
            finally:
                conn.close()
        try:
            self.assertIn("南天映选", read("/")[1].decode("utf8"))
            self.assertEqual(read("/assets/gallery.js")[0], 200)
            self.assertEqual(read("/assets/gallery.css")[0], 200)
            self.assertEqual(len(json.loads(read("/library.json")[1])["rows"]), 662)
            self.assertEqual(read("/SKILL.md")[0], 404)
            self.assertEqual(read("/../README.md")[0], 404)
            self.assertEqual(read("/", {"Host": "not-local.invalid"})[0], 403)
            self.assertEqual(read("/", {"Range": "bytes=0-3"}), (206, b"<!do"))
            self.assertEqual(read("/", {"Range": "bytes=2-1"})[0], 416)
            self.assertTrue(g.running(server.server_port, server.buffers["/health"]))
            path = "/prompt/twoclipping-5cba86"
            headers = {"Origin": f"http://127.0.0.1:{server.server_port}", "X-Yingxuan-Reader": "1"}
            with patch.object(prompt_reader, "read_one", return_value="one prompt") as one:
                self.assertEqual(read(path)[0], 404)
                self.assertEqual(read(path, {}, "POST")[0], 403)
                self.assertEqual(read(path, dict(headers, Origin="https://invalid.test"), "POST")[0], 403)
                self.assertEqual(read("/prompt/other", headers, "POST")[0], 404)
                one.assert_not_called()
                self.assertEqual(read(path, headers, "POST"), (200, b"one prompt"))
                one.assert_called_once_with("https://prompt-motion.com/twoclipping-5cba86")
        finally:
            server.shutdown()
            server.server_close()
            thread.join()


if __name__ == "__main__":
    unittest.main()

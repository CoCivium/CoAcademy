#!/usr/bin/env python3
"""Rules for the CoCivium site starter (docs/starter). Standard library only.

Run: python3 -I -B -m unittest discover -s tests -p 'test_starter_r0.py'
Each rule carries a CoJustify (why it exists) in docs/starter/.well-known/lessons.jsonl
or in CoCivium docs/Business/SITES_SYNTH_FIRST_R0.md (rules 7-14).
"""
import json
import re
import unittest
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
STARTER = ROOT / "docs" / "starter"


class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.title, self.desc, self.canon, self.lang = "", None, None, None
        self.links, self.alternates, self.jsonld, self.media, self.imgs = [], [], [], [], []
        self._in_title = self._in_ld = False
        self._buf = []

    def handle_starttag(self, tag, attrs):
        a = {k: (v or "") for k, v in attrs}
        if tag == "html":
            self.lang = a.get("lang")
        elif tag == "title":
            self._in_title = True
        elif tag == "meta" and a.get("name") == "description":
            self.desc = a.get("content")
        elif tag == "link":
            rel = a.get("rel", "").split()
            if "canonical" in rel:
                self.canon = a.get("href")
            if "alternate" in rel:
                self.alternates.append(a)
        elif tag == "a":
            self.links.append(a.get("href", ""))
        elif tag == "script" and a.get("type") == "application/ld+json":
            self._in_ld, self._buf = True, []
        elif tag in ("video", "audio"):
            self.media.append((tag, a))
        elif tag == "img":
            self.imgs.append(a)

    def handle_endtag(self, tag):
        if tag == "title":
            self._in_title = False
        elif tag == "script" and self._in_ld:
            self._in_ld = False
            self.jsonld.append("".join(self._buf))

    def handle_data(self, data):
        if self._in_title:
            self.title += data
        if self._in_ld:
            self._buf.append(data)


def parse(html):
    p = Page()
    p.feed(html)
    return p


HIDDEN = [
    (re.compile(r"display\s*:\s*none", re.I), "display:none"),
    (re.compile(r"visibility\s*:\s*hidden", re.I), "visibility:hidden"),
    (re.compile(r"font-size\s*:\s*0(?![.\d])", re.I), "font-size:0"),
    (re.compile(r"opacity\s*:\s*0(?![.\d])", re.I), "opacity:0"),
    (re.compile(r"(?:left|top|text-indent)\s*:\s*-\d{3,}px", re.I), "off-screen"),
]
ALLOWED_OFFSCREEN = re.compile(r"\.skip\s*\{[^}]*\}")  # a skip link, shown on focus (.skip:focus)


def hidden_text_findings(html, css):
    found = []
    css_wo_skip = ALLOWED_OFFSCREEN.sub("", css)
    if ALLOWED_OFFSCREEN.search(css) and ".skip:focus" not in css:
        found.append("skip link never becomes visible")
    for text in (css_wo_skip, " ".join(re.findall(r'style="([^"]*)"', html))):
        found += [name for rx, name in HIDDEN if rx.search(text)]
    if re.search(r"\bhidden\b(?=[^>]*>)", re.sub(r"<!--.*?-->", "", html, flags=re.S)):
        found.append("hidden attribute")
    return found


def visitor_link_findings(links):
    bad = []
    for href in links:
        if re.search(r"github\.com/[^/]+/[^/]+/(blob|tree|raw)/", href) or "raw.githubusercontent.com" in href:
            bad.append(href)
    return bad


def media_findings(media):
    bad = []
    for tag, a in media:
        if "autoplay" in a and "muted" not in a:
            bad.append(tag + " autoplays with sound")
        if "controls" not in a:
            bad.append(tag + " has no controls")
    return bad


def active_html(html):
    return re.sub(r"<!--.*?-->", "", html, flags=re.S)


class StarterRules(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.html = (STARTER / "index.html").read_text(encoding="utf-8")
        cls.css = (STARTER / "family.css").read_text(encoding="utf-8")
        cls.site_css = (STARTER / "site.css").read_text(encoding="utf-8")
        cls.page = parse(active_html(cls.html))

    def test_machine_description_matches_the_visible_page(self):
        p = self.page
        self.assertEqual(len(p.jsonld), 1)
        d = json.loads(p.jsonld[0])
        self.assertEqual(d["name"], p.title.strip())
        self.assertEqual(d["description"], p.desc)
        self.assertEqual(d["url"], p.canon)
        self.assertEqual(d["inLanguage"], p.lang)

    def test_no_hidden_text_for_machines(self):
        self.assertEqual(hidden_text_findings(self.html, self.css + self.site_css), [])

    def test_people_are_never_sent_to_raw_repository_files(self):
        self.assertEqual(visitor_link_findings(self.page.links), [])

    def test_synth_twin_is_linked_openly_and_exists(self):
        md = [a for a in self.page.alternates if a.get("type") == "text/markdown"]
        self.assertEqual(len(md), 1)
        self.assertTrue((STARTER / md[0]["href"]).is_file())
        self.assertIn(md[0]["href"], self.page.links, "the twin is also linked where people can see it")

    def test_one_plain_sentence_and_one_action(self):
        self.assertEqual(self.page.desc, self.page.desc.strip())
        self.assertLessEqual(len(self.page.desc), 160)
        self.assertEqual(self.html.count('class="button"'), 1, "one main action")

    def test_improve_this_footer_and_fork(self):
        self.assertIn("See something to make better", self.html)
        self.assertIn("make your own copy", self.html)

    def test_media_never_starts_by_itself(self):
        self.assertEqual(media_findings(self.page.media), [])
        for tag, a in self.page.media:
            if tag == "video":
                self.assertIn("<track", active_html(self.html), "films carry subtitles")

    def test_pictures_have_words_and_size(self):
        for img in self.page.imgs:
            self.assertTrue(img.get("alt", "").strip(), img)
            self.assertTrue(img.get("width") and img.get("height"), img)

    def test_site_css_changes_only_the_allowed_variables(self):
        body = re.sub(r"/\*.*?\*/", "", self.site_css, flags=re.S).strip()
        m = re.fullmatch(r":root\s*\{([^}]*)\}", body)
        self.assertIsNotNone(m, "site.css holds one :root block and nothing else")
        names = set(re.findall(r"(--[\w-]+)\s*:", m.group(1)))
        self.assertLessEqual(names, {"--ground", "--panel", "--ink", "--quiet", "--accent", "--accent-ink", "--line"})

    def test_node_card_and_lessons(self):
        card = json.loads((STARTER / ".well-known" / "cocivium-node.json").read_text(encoding="utf-8"))
        for key in ("name", "purpose", "status", "human_front", "synth_twin", "forked_from",
                    "fork_here", "forks_known", "improve_here", "lessons", "payback", "licence"):
            self.assertIn(key, card, key)
        self.assertEqual(card["purpose"], self.page.desc)
        lessons = (STARTER / ".well-known" / card["lessons"]).read_text(encoding="utf-8").splitlines()
        self.assertTrue(lessons)
        for line in lessons:
            row = json.loads(line)
            for key in ("date", "kind", "about", "why", "source", "undoable", "by"):
                self.assertIn(key, row)
            self.assertIn(row["kind"], ("lesson", "cojustify"))


class TheCheckersBite(unittest.TestCase):
    """Each rule is broken on purpose, to show that its checker isn't a dead check."""

    def test_hidden_text_is_caught(self):
        for bad_css in (".x{display:none}", ".x{font-size:0}", ".x{left:-9999px}", ".x{opacity:0}"):
            self.assertTrue(hidden_text_findings("", bad_css), bad_css)
        self.assertTrue(hidden_text_findings('<p style="visibility:hidden">x</p>', ""))
        self.assertTrue(hidden_text_findings(".skip{left:-999px}", ".skip{left:-999px}"))
        self.assertEqual(hidden_text_findings("", ".skip{left:-999px}.skip:focus{left:8px}"), [])

    def test_raw_repository_links_are_caught(self):
        self.assertTrue(visitor_link_findings(["https://github.com/CoCivium/X/blob/main/a.md"]))
        self.assertTrue(visitor_link_findings(["https://raw.githubusercontent.com/CoCivium/X/main/a"]))
        self.assertEqual(visitor_link_findings(["https://cocivium.org/"]), [])

    def test_autoplay_is_caught(self):
        self.assertTrue(media_findings([("video", {"autoplay": "", "controls": ""})]))
        self.assertTrue(media_findings([("audio", {})]))
        self.assertEqual(media_findings([("video", {"controls": "", "autoplay": "", "muted": ""})]), [])


if __name__ == "__main__":
    unittest.main()

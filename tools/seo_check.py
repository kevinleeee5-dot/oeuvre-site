#!/usr/bin/env python3
"""Check the search data of the whole site. Run after tools/build.py:

    python3 tools/seo_check.py            the files in this folder
    python3 tools/seo_check.py --live     the published site as well (status, redirects, private files, crawler names)

Prints what is wrong and ends with CLEAN or a count. Rules: docs/seo.md
"""
import json
import re
import sys
import urllib.error
import urllib.request
from html import unescape
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
U = "https://oeuvre.co.nz"
SKIP = ("proto", "docs", "tools", "content", "lab", ".git", ".claude", "node_modules", "api")
bad = []


def say(where, what):
    bad.append(f"{where}: {what}")


def attr(tag, name):
    m = re.search(rf'\b{name}="([^"]*)"', tag)
    return unescape(m[1]) if m else None


def width(s):
    """Room a text takes in a result: a Chinese character counts for two."""
    return sum(2 if ord(ch) > 0x2E80 else 1 for ch in s)


def file_of(url):
    path = url.split("#")[0].split("?")[0].removeprefix(U)
    f = ROOT / path.lstrip("/")
    return f / "index.html" if path.endswith("/") or path == "" else f


def read_page(f):
    h = f.read_text(encoding="utf-8")
    p = {"html": h, "rel": str(f.relative_to(ROOT)), "alts": {}}
    metas = re.findall(r"<meta [^>]*>", h)
    get = lambda k, v: next((attr(m, "content") for m in metas if attr(m, k) == v), None)
    p.update(title=unescape((re.search(r"<title>(.*?)</title>", h, re.S) or [0, ""])[1]), desc=get("name", "description"), robots=get("name", "robots") or "",
             ogurl=get("property", "og:url"), ogimg=get("property", "og:image"), ogtitle=get("property", "og:title"), lang=attr(re.search(r"<html[^>]*>", h)[0], "lang"))
    for l in re.findall(r"<link [^>]*>", h):
        if attr(l, "rel") == "canonical":
            p["canonical"] = attr(l, "href")
        if attr(l, "rel") == "alternate" and attr(l, "hreflang"):
            p["alts"][attr(l, "hreflang")] = attr(l, "href")
    return p


def check_files():
    pages = [read_page(f) for f in sorted(ROOT.rglob("*.html")) if f.relative_to(ROOT).parts[0] not in SKIP]
    index = [p for p in pages if "noindex" not in p["robots"]]
    listed = re.findall(r"<loc>(.*?)</loc>", (ROOT / "sitemap.xml").read_text())
    byurl = {}
    for p in index:
        w, me = p["rel"], U + "/" + p["rel"].removesuffix("index.html")
        for k in ("title", "desc", "canonical", "ogurl", "ogimg", "ogtitle", "lang"):
            if not p.get(k):
                say(w, f"no {k}")
        can = p.get("canonical")
        if can != p["ogurl"]:
            say(w, f"og:url {p['ogurl']} is not the canonical {can}")
        if can == me:
            byurl[me] = p
            if me not in listed:
                say(w, "not in sitemap.xml")
        elif can not in listed:
            say(w, f"canonical {can} is not in sitemap.xml")
        if p["title"] and width(p["title"]) > 75:
            say(w, f"title too long ({width(p['title'])}, 75 at most)")
        if p["desc"] and not 60 <= width(p["desc"]) <= (215 if p["lang"].startswith("mi") else 170):
            say(w, f"description {width(p['desc'])} long (60 to 170; te reo Māori to 215)")
        if len(re.findall(r"<h1[ >]", p["html"])) != 1:
            say(w, "needs exactly one h1")
        for i in re.findall(r"<img [^>]*>", p["html"]):
            if attr(i, "alt") is None:
                say(w, "picture without alt: " + (attr(i, "src") or ""))
        if p["ogimg"] and not file_of(p["ogimg"]).exists():
            say(w, "share picture missing: " + p["ogimg"])
        for x in re.findall(r'<script type="application/ld\+json">(.*?)</script>', p["html"], re.S):
            try:
                json.loads(x)
            except ValueError as e:
                say(w, f"structured data does not parse: {e}")
        if "application/ld+json" not in p["html"]:
            say(w, "no structured data")
        for href in re.findall(r'<a [^>]*href="(/[^"]*)"', p["html"]):
            if not file_of(href).exists():
                say(w, "dead link " + href)
            elif not href.split("#")[0].split("?")[0].endswith("/") and file_of(href).is_dir():
                say(w, "link without / at the end: " + href)
    for u in listed:
        if u not in byurl:
            say("sitemap.xml", f"{u} is not an indexable page of its own")
    for u, p in byurl.items():                                   # languages name each other, and themselves
        for l, a in p["alts"].items():
            if l != "x-default" and a not in byurl:
                say(p["rel"], f"hreflang {l} goes to {a}, which is not its own page")
            elif l != "x-default" and byurl[a]["alts"] != p["alts"]:
                say(p["rel"], f"hreflang {l}: {a} does not name the same set")
        if p["alts"] and u not in p["alts"].values():
            say(p["rel"], "hreflang leaves out the page itself")
    for k in ("title", "desc"):
        seen = {}
        for u, p in byurl.items():
            if p[k] in seen:
                say(p["rel"], f"same {k} as {seen[p[k]]}")
            seen[p[k]] = p["rel"]
    # the text of an open project, in the page for readers without script, must say what the moving version says
    for f in (ROOT / "content/work").glob("*.html"):
        script = ROOT / f"assets/work/{f.stem}.js"
        if not script.exists():
            say(f"content/work/{f.name}", f"no moving version: assets/work/{f.stem}.js is missing")
            continue
        js = script.read_text(encoding="utf-8")
        flat = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", js.replace("&nbsp;", " ")))
        for t in re.findall(r"<p>([^<:]+)</p>", f.read_text(encoding="utf-8")):
            if t not in flat:
                say(f"content/work/{f.name}", "the project page says something else now: " + t)
    print(f"{len(byurl)} indexable addresses, {len(pages) - len(index)} pages kept out of search")


def ask(url, agent="Mozilla/5.0"):
    class Stay(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, *a):
            return None
    try:
        with urllib.request.build_opener(Stay).open(urllib.request.Request(url, headers={"User-Agent": agent}), timeout=20) as r:
            return r.status, r.headers.get("Location", "")
    except urllib.error.HTTPError as e:
        return e.code, e.headers.get("Location", "")


def check_live():
    for u in re.findall(r"<loc>(.*?)</loc>", (ROOT / "sitemap.xml").read_text()):
        code, _ = ask(u + "?me=1")
        if code != 200:
            say(u, f"answers {code}")
    for path in ("/content/en.json", "/tools/build.py", "/docs/seo.md", "/proto/nav.html", "/README.md", "/.git/config", "/api/digest.php", "/nope/"):
        code, _ = ask(U + path)
        if code not in (403, 404):
            say(path, f"should not be public, answers {code}")
    if ask("https://www.oeuvre.co.nz/services/") != (301, U + "/services/"):
        say("www", "does not go to the address without www")
    # by name only: a host may let the real crawler in and stop one that only uses its name. Bing Webmaster Tools has the true answer
    for bot in ("Googlebot/2.1", "bingbot/2.0", "OAI-SearchBot/1.3", "ChatGPT-User/1.0", "GPTBot/1.3", "PerplexityBot/1.0", "ClaudeBot/1.0", "Applebot/0.1"):
        code, _ = ask(U + "/services/?me=1", f"Mozilla/5.0 (compatible; {bot})")
        print(f"  {bot:20} {code}{'' if code == 200 else '   <- check with the host'}")


if __name__ == "__main__":
    check_files()
    if "--live" in sys.argv:
        check_live()
    print("\n".join(bad) + (f"\n{len(bad)} to look at" if bad else "CLEAN"))
    sys.exit(bool(bad))

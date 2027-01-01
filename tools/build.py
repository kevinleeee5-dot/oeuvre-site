#!/usr/bin/env python3
"""Build the Oeuvre site as plain static files from content/<lang>.json.

    python3 tools/build.py

Writes every page (index.html, work/…, services/…, studio/, contact/, privacy/, 404.html), sitemap.xml, robots.txt and llms.txt.
Search data (title, description, share picture, structured data, sitemap, llms.txt) comes from the same content files:
see docs/seo.md. After a build run  python3 tools/seo_check.py
English lives at the root. A finished translation (content/zh.json, content/mi.json with "ready": true in
the languages list) is written under /zh/ or /mi/; missing keys fall back to English.
"""
import datetime
import hashlib
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content"
VERSION = "20270101x"  # bump to bust caches of css/js
COVER = {"stillora": "stillora-silver"}   # pictures are kept 30 days by browsers: a changed cover gets a new name
# the sound toggle: a speaker; off = a small cross, on = three bars as waves (css animates them)
SOUND_ICON = ('<svg class="spk" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" focusable="false">'
              '<path d="M3.5 7.6h2.8L10 4.4v11.2l-3.7-3.2H3.5z" fill="currentColor"/>'
              '<path class="x" d="M13 8.2l3.6 3.6M16.6 8.2L13 11.8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>'
              '</svg><span class="snd" aria-hidden="true"><i></i><i></i><i></i></span>')


# Latin: Inter Tight + Geist Mono. Chinese pages add Noto Sans SC (思源黑体): 900 for menus and titles, 300 for the rest,
# with Inter Tight's heavy weights so Latin words in those titles match
FONTS = "https://fonts.googleapis.com/css2?family=Inter+Tight:wght@300..600&amp;family=Geist+Mono:wght@300;400&amp;display=swap"
FONTS_ZH = ("https://fonts.googleapis.com/css2?family=Inter+Tight:wght@300..900&amp;family=Geist+Mono:wght@300;400"
            "&amp;family=Noto+Sans+SC:wght@300..900&amp;display=swap")


def clarity(s):
    """Microsoft Clarity (traffic, heatmaps, session replays). Chat text is masked in the figure's frame."""
    i = s.get("clarityId")
    if not i:
        return ""
    return ('<script>(function(c,l,a,r,i,t,y){if(c.location.hostname!=="oeuvre.co.nz")return;try{var m=new URLSearchParams(c.location.search).get("me");if(m==="1")localStorage.setItem("oeuvre.me","1");else if(m==="0")localStorage.removeItem("oeuvre.me");if(localStorage.getItem("oeuvre.me")==="1")return}catch(e){}c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};'
            't=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];'
            'y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","' + esc(i) + '");</script>')


def esc(s):
    return html.escape(str(s), quote=True)


def strong(s):
    """**text** -> <strong>text</strong>, on already-escaped text."""
    return re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", s)


def merge(base, over):
    if over is None:
        return base
    if isinstance(base, dict) and isinstance(over, dict):
        out = dict(base)
        for k, v in over.items():
            out[k] = merge(base.get(k), v)
        return out
    return over


def text(s):
    """Markup and [links](…) out, spaces in order: for descriptions and fingerprints."""
    return re.sub(r"\s+", " ", re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", re.sub(r"<[^>]+>", " ", s))).strip()


def shorten(s, n=155):
    """A description made from page text: whole sentences while they fit, otherwise whole words."""
    s = text(s)
    if len(s) <= n:
        return s
    ends = [m.end() for m in re.finditer(r"[.!?](?= )|[。！？]", s) if m.end() <= n]
    return s[:ends[-1]].strip() if ends else s[:n - 1].rsplit(" ", 1)[0].rstrip(" ,;:—") + "…"


def local(c, href):
    """A site address in the language of the page, or in English where that page has no translation."""
    return href if c["lang"] == "en" or c["lang"] not in LANGS.get(href, (c["lang"],)) else f"/{c['lang']}{href}"


def links(c, s):
    """[text](/address/) -> a link, on already-escaped text."""
    return re.sub(r"\[([^\]]+)\]\((/[^)]*)\)", lambda m: f'<a href="{local(c, m[2])}">{m[1]}</a>', s)


# pages that are not written in every language: the others link to the English one
LANGS = {"/services/ai/": ("en", "zh")}
OG = {"src": "/assets/og.png", "w": 1200, "h": 630}


# ---------------------------------------------------------------- shell

def jsonld(c, page_id, canonical, crumbs, extra=()):
    """Structured data, only from facts in the content files. Nothing here that a visitor cannot also read or check."""
    s = c["site"]
    U = s["url"]
    if page_id == "home":
        org = {"@type": "Organization", "@id": U + "/#org", "name": s["name"], "url": U + "/",
               "legalName": "BNB Management Consulting Ltd", "description": s["metaDescription"],
               "disambiguatingDescription": s["descriptor"], "slogan": s["statement"].replace("\n", " "),
               "email": s["email"], "logo": {"@type": "ImageObject", "url": U + "/assets/icon-512.png", "width": 512, "height": 512},
               "image": U + "/assets/og.png",
               "address": {"@type": "PostalAddress", "addressLocality": "Auckland", "addressCountry": "NZ"},
               "areaServed": s["areaServed"], "knowsLanguage": s["spoken"], "knowsAbout": s["knowsAbout"],
               "contactPoint": {"@type": "ContactPoint", "contactType": "sales", "email": s["email"], "url": U + local(c, "/contact/"),
                                "availableLanguage": s["spoken"]}}
        if s.get("sameAs"):
            org["sameAs"] = s["sameAs"]
        graph = [org, {"@type": "WebSite", "@id": U + "/#site", "url": U + "/", "name": s["name"],
                       "inLanguage": [l["code"] for l in c["languages"] if l["ready"]], "publisher": {"@id": U + "/#org"}}]
    elif page_id == "notfound":
        return ""
    else:
        crumbs = [(s["home"], U + local(c, "/"))] + list(crumbs)
        graph = [{"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": i + 1, "name": n, "item": u} for i, (n, u) in enumerate(crumbs)]}]
    graph += extra
    return '<script type="application/ld+json">' + json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/") + "</script>"


def provider(c):
    return {"@type": "Organization", "@id": c["site"]["url"] + "/#org", "name": c["site"]["name"], "url": c["site"]["url"] + "/"}


def service(c, name, what, url, **more):
    return {"@type": "Service", "@id": url, "name": name, "description": text(what), "url": url, "provider": provider(c),
            "areaServed": c["site"]["areaServed"], **more}


def page(c, *, path, page_id, section, title, description, body, crumbs=(), extra=(), image=None, own=None, head=""):
    """One page. path has no language in front. own = the languages the text exists in; the others point to the English address."""
    s = c["site"]
    lang_prefix = "" if c["lang"] == "en" else f"/{c['lang']}"
    ready = [l["code"] for l in c["languages"] if l["ready"]]
    own = [l for l in ready if l in (own or ready)]
    lost = page_id == "notfound"
    full_title = s.get("homeTitle", s["name"]) if page_id == "home" else (title if s["name"] in title else f"{title} | {s['name']}")
    at = lambda l: s["url"] + ("" if l == "en" else f"/{l}") + path
    canonical = at(c["lang"] if c["lang"] in own else "en")
    alternates = [] if lost or len(own) < 2 or c["lang"] not in own else [(l, at(l)) for l in own] + [("x-default", at("en"))]
    image = {"alt": s.get("ogAlt", s["name"]), **(image or OG)}
    pic = s["url"] + image["src"]
    langs = []
    cur_label = next((l["label"] for l in c["languages"] if l["code"] == c["lang"]), c["lang"].upper())
    for l in c["languages"]:
        if l.get("hidden"):                       # e.g. 中 while the Chinese site is off: no chip, no link
            continue
        cur = l["code"] == c["lang"]
        if l["ready"]:
            there = "/" if lost else path if l["code"] in LANGS.get(path, ready) else "/services/"
            href = ("" if l["code"] == "en" else f"/{l['code']}") + there
            langs.append(f'<a href="{esc(href)}" lang="{esc(l["code"])}" hreflang="{esc(l["code"])}"'
                         f'{" aria-current=\"true\"" if cur else ""} title="{esc(l["name"])}">{esc(l["name"])}</a>')
        else:
            langs.append(f'<span aria-disabled="true" lang="{esc(l["code"])}" title="{esc(l["name"])} — {esc(s["soon"])}">{esc(l["name"])}</span>')
    alt_links = "\n".join(f'<link rel="alternate" hreflang="{a}" href="{esc(h)}">' for a, h in alternates)
    mini = ""
    if page_id != "home":
        items = "".join(
            f'<li><a href="{lang_prefix}{m["href"]}"{" aria-current=\"page\"" if m["id"] == section else ""}>{esc(m["label"])}</a></li>'
            for m in c["menu"])
        mini = f'<nav class="mini" aria-label="{esc(s["sections"])}"><ul>{items}</ul></nav>'
    return f"""<!doctype html>
<html lang="{esc(c['htmlLang'])}" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content">
<title>{esc(full_title)}</title>
<meta name="description" content="{esc(description)}">
<meta name="google-site-verification" content="HdM9d1ZrdcDQDWXiHn4fNgn0pB8N0wssrnslsydQ_Ps">
<meta name="msvalidate.01" content="D5CFA2035A028D127F41CD17BF8670DD">
{'<meta name="robots" content="noindex">' if lost else '<meta name="robots" content="max-image-preview:large">' + chr(10) + f'<link rel="canonical" href="{esc(canonical)}">'}
{alt_links}
<meta property="og:type" content="website">
<meta property="og:site_name" content="{esc(s['name'])}">
<meta property="og:title" content="{esc(full_title)}">
<meta property="og:description" content="{esc(description)}">
<meta property="og:url" content="{esc(canonical)}">
<meta property="og:locale" content="{esc(c.get('ogLocale', c['htmlLang'].replace('-', '_')))}">
<meta property="og:image" content="{esc(pic)}">
<meta property="og:image:width" content="{image["w"]}">
<meta property="og:image:height" content="{image["h"]}">
<meta property="og:image:alt" content="{esc(image['alt'])}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(full_title)}">
<meta name="twitter:description" content="{esc(description)}">
<meta name="twitter:image" content="{esc(pic)}">
<meta name="theme-color" content="#000000">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Oeuvre">
<link rel="manifest" href="/assets/site.webmanifest">
{jsonld(c, page_id, canonical, crumbs, extra)}
{clarity(s)}
{ICONS}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preload" as="style" href="{FONTS_ZH if c['lang'] == 'zh' else FONTS}" onload="this.onload=null;this.rel='stylesheet'">
<noscript><link rel="stylesheet" href="{FONTS_ZH if c['lang'] == 'zh' else FONTS}"></noscript>
<link rel="stylesheet" href="/assets/site.css?v={VERSION}">
<script>(function(d){{d.className=d.className.replace('no-js','js');try{{if(sessionStorage.getItem('oeuvre-iris')&&!matchMedia('(prefers-reduced-motion: reduce)').matches)d.className+=' arriving'}}catch(e){{}}{"try{if(!localStorage.getItem('oeuvre-intro')||/[?&]intro(&|$)/.test(location.search))d.className+=' intro'}catch(e){}" if page_id == 'home' else ''}}})(document.documentElement)</script>
{head}<script src="/assets/site.js?v={VERSION}" defer></script>
</head>
<body class="p-{page_id}" data-page="{'work' if page_id == 'show' else page_id}" data-section="{esc(section)}">
<a class="skip" href="#main">{esc(s['skip'])}</a>
<header class="bar">
  <a class="mark" href="{lang_prefix}/" aria-label="{esc(s['name'])} — {esc(s['home'])}">{esc(s['name'])}</a>
  {mini}
  {'<button class="snd-btn" type="button" id="soundToggle" aria-pressed="false" aria-label="' + esc(s['sound_on']) + '" data-on="' + esc(s['sound_off']) + '" data-off="' + esc(s['sound_on']) + '">' + SOUND_ICON + '</button>\n  <button class="chip" type="button" id="indexToggle" aria-pressed="false" data-on="' + esc(s['float']) + '" data-off="' + esc(s['index']) + '"' + (' data-hover="' + esc(s['indexHover']) + '"' if s.get('indexHover') else '') + '>' + esc(s['index']) + '</button>' if page_id == 'home' else ''}{'<button class="shut" type="button" hidden>' + esc(c['work']['close']) + '</button>' if page_id == 'show' else ''}
</header>
{body}
{cta(c, lang_prefix, c["studio"].get("close") if page_id == "studio" else None) if page_id not in ("home", "contact", "notfound", "show") else ""}
{'' if page_id == "show" else f"""<footer class="foot">
  <p class="foot-legal">{esc(s['legal'])} <a class="foot-link" href="{lang_prefix}/privacy/">{esc(c['privacy']['link'])}</a></p>
  <details class="langs"><summary aria-label="{esc(s['languages'])}: {esc(cur_label)}">{esc(cur_label)}</summary><div class="lang-menu" role="group" aria-label="{esc(s['languages'])}">{''.join(langs)}</div></details>
</footer>"""}
<canvas id="iris" aria-hidden="true"></canvas>
<div id="live" class="sr-only" aria-live="polite"></div>
{WORK_JS if page_id == "show" else ""}</body>
</html>
"""


def cta(c, P, own=None):
    """The way to the contact page. A page may have its own last line, with its own link under it."""
    s = c["site"]
    if own:
        return (f'<aside class="cta wrap own"><h2 class="big1">{phrases(own["line"])}</h2>'
                f'<a class="seen" href="{P}/contact/"><span>{esc(own["link"])}</span><span class="arr" aria-hidden="true">→</span></a></aside>')
    return (f'<aside class="cta wrap"><p class="kicker">{esc(s["ctaLead"])}</p>'
            f'<a class="cta-link" href="{P}/contact/"><span>{esc(s["ctaLink"])}</span><span class="arr" aria-hidden="true">→</span></a></aside>')


def back(c, href):
    return f'<a class="back" href="{esc(href)}"><span aria-hidden="true">←</span> {esc(c["site"]["back"])}</a>'


ICONS = ('<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">\n<link rel="icon" href="/assets/icon-192.png" sizes="192x192" type="image/png">\n'
         '<link rel="apple-touch-icon" href="/assets/icon-180.png">')

# the scripts and styles of the projects that open: assets/work/<id>-first.js, <id>.js, <id>.css, for every text in content/work/
OPEN = sorted(f.stem for f in (CONTENT / "work").glob("*.html"))
there = lambda names: [n for n in names if (ROOT / "assets/work" / n).exists()]
WORK_CSS = "".join(f'<link rel="stylesheet" href="/assets/work/{f}?v={VERSION}">\n' for f in there(["show.css"] + [k + ".css" for k in OPEN]))
WORK_JS = "".join(f'<script src="/assets/work/{f}?v={VERSION}"></script>\n' for f in there([k + x for k in OPEN for x in ("-first.js", ".js")] + ["show.js"]))


# ---------------------------------------------------------------- pages

def home(c, P):
    s = c["site"]
    words = "".join(
        f'<li><a class="word" data-i="{i}" data-id="{m["id"]}"{(' data-float="' + esc(m["float"]) + '"') if m.get("float") else ""} href="{P}{m["href"]}">{esc(m.get("home", m["label"]))}<sup aria-hidden="true">0{i + 1}</sup></a></li>'
        for i, m in enumerate(c["menu"]))
    nm = "".join(f'<span style="animation-delay:{0.12 * i:.2f}s">{esc(ch)}</span>' for i, ch in enumerate(s["name"]))
    ln = "".join(f"<span>{esc(t.strip().rstrip('.'))}.</span>" for t in s["statement"].split(". ") if t.strip().strip("."))
    body = f"""<div id="intro" aria-hidden="true"><canvas id="introC"></canvas><div class="i-name">{esc(s["name"])}</div></div>
<main id="main" class="home">
  <h1 class="sr-only">{esc(s.get('homeH1', s['name'] + ' — ' + s['statement']))}</h1>
  <div class="being">
    <iframe id="being" src="/being/index.html?v={VERSION}{'&amp;lang=zh' if c['lang'] == 'zh' else ''}" title="{esc(s['beingTitle'])}" allow="camera; microphone; autoplay"></iframe>
  </div>
  <nav class="words" aria-label="Main"><ul>{words}</ul></nav>
  <div id="tags" aria-hidden="true" data-tags="{esc(json.dumps(c.get('homeTags', []), ensure_ascii=False))}"></div>
  <canvas id="menu" aria-hidden="true"></canvas>
  <a id="wordHit" class="word-hit" href="{P}{c["menu"][0]["href"]}" aria-hidden="true" tabindex="-1"></a>
  <div class="home-foot">
    <div class="home-copy"><p class="home-statement">{esc(s['statement']).replace(chr(10), '<br>').replace('. ', '.<br>').replace('。', '。<br>', 1)}</p>
    <p class="home-support">{esc(s.get('support',''))}</p></div>
  </div>
</main>"""
    return body


def srcset(src):
    """disc-x.webp, with disc-x-960.webp and disc-x-1400.webp beside it where they exist."""
    p = ROOT / src.lstrip("/")
    found = sorted((int(m[1]), f.name) for f in p.parent.glob(p.stem + "-*.webp") if (m := re.fullmatch(re.escape(p.stem) + r"-(\d+)", f.stem)))
    return ", ".join([f"{src.rsplit('/', 1)[0]}/{n} {w}w" for w, n in found] + [f"{src} {webp_width(p)}w"])


def webp_width(p):
    b = p.read_bytes()[:32]
    kind = b[12:16]
    if kind == b"VP8X":
        return 1 + int.from_bytes(b[24:27], "little")
    if kind == b"VP8L":
        return 1 + (int.from_bytes(b[21:25], "little") & 0x3FFF)
    return int.from_bytes(b[26:28], "little") & 0x3FFF


def work(c, opened=None):
    """The row of discs (assets/work/show.js rolls it). The projects are in the page itself, so they can be read without script.
    opened = the project whose own address this is: its text is in the page too, and the script puts the moving version in its place."""
    W, out = c["work"], []
    for i, k in enumerate(W["order"]):
        p = W["projects"][k]
        first = i == 0 and not opened
        tag, attr = ("a", f' class="disc opens" href="{local(c, "/work/")}{k}/"') if p.get("page") is not None else ("button", ' class="disc" type="button"')
        out.append(f"""<{tag}{attr} data-id="{k}" draggable="false"><img class="obj" src="/assets/work/m/disc-{COVER.get(k, k)}-960.webp" srcset="{srcset(f'/assets/work/m/disc-{COVER.get(k, k)}.webp')}" sizes="(max-width: 760px) min(80vw, 50vh), min(74vh, 60vw)" alt="" fetchpriority="{'high' if first else 'low'}" draggable="false"><span class="txt"><b>{esc(p['name'])}</b> <span>{esc(p['line'])}</span></span></{tag}>""")
    one = W["projects"][W["order"][0]]
    body = ""
    if opened:
        body = (CONTENT / "work" / f"{opened}.html").read_text(encoding="utf-8").strip()
        body = re.sub(r'href="(/[^"]*)"', lambda m: f'href="{local(c, m[1])}"', body)
    return f"""<main id="main" tabindex="-1">
  <h1 class="sr-only">{esc(W['projects'][opened]['page'].get('h1') or W['projects'][opened]['name'] + ': ' + W['projects'][opened]['line'] if opened else W['title'])}</h1>
  <div id="stage">
    <div id="discs">
{chr(10).join(out)}
    </div><script>try{{const k=sessionStorage.getItem("oeuvre-disc"),e=k&&document.querySelector('#discs [data-id="'+k+'"]');if(e){{e.classList.add("here");e.parentNode.classList.add("kept");e.firstElementChild.decoding="sync"}}}}catch{{}}</script>
    <div id="caption" aria-live="polite"><p class="nm">{esc(one['name'])}</p><p class="ln">{esc(one['line'])}</p></div>
  </div>
</main>
<div id="case" lang="en" hidden><div id="scroll" tabindex="-1">{body}</div></div>"""


def alone(c, k, html_page):
    """A project that is a page of its own, outside the row (content/pages/<id>.html, assets/work/<id>/): the head with the search data
    is the same as everywhere, the rest is its own. The row leads to it (show.js) and its Close leads back to the row."""
    head, found, _ = html_page.partition('<link rel="preconnect" href="https://fonts.googleapis.com">')
    assert found
    s, P = c["site"], "" if c["lang"] == "en" else f"/{c['lang']}"
    own = (CONTENT / "pages" / f"{k}.html").read_text(encoding="utf-8").replace("{{V}}", VERSION)
    music = '<button class="music" type="button" hidden>Play music</button>'
    return f"""{head}<script>(f=>{{f();addEventListener("resize",f)}})(()=>document.documentElement.style.setProperty("--h",innerHeight/100+"px"))</script>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600&amp;display=swap">
<link rel="stylesheet" href="/assets/work/{k}/page.css?v={VERSION}">
<noscript><style>.run,.ch,.type{{height:auto!important;margin:0!important}}.pin{{position:static!important;height:auto!important;display:block!important;visibility:visible!important;padding:0 24px!important}}.pin *{{position:static!important;opacity:1!important;visibility:visible!important;transform:none!important}}h1,h2,p{{margin:24px 0!important}}main{{padding-top:90px}}canvas,.lay,.pads,.caps,.end img{{display:none!important}}</style></noscript>
</head>
<body>
<a class="skip" href="#main">{esc(s['skip'])}</a>
<header class="bar"><a class="mark" href="{P}/" aria-label="{esc(s['name'])} — {esc(s['home'])}">{esc(s['name'])}</a>{music}<a class="shut" href="{P}/work/">{esc(c['work']['close'])}</a></header>
<div lang="en">
{own.strip()}
</div>
</body>
</html>
"""


def project_head(c, k):
    """Search data of a project page. Everything has a default made from the name and the line; "page" in the content file overrides it."""
    s, p = c["site"], c["work"]["projects"][k]
    g = p["page"]
    line = p["line"].rstrip(".。")
    title = g.get("metaTitle") or f"{p['name']} — {line} | {s['name']}"
    desc = g.get("metaDescription") or shorten(p["line"] + (s["descriptor"] + "。" if c["lang"] == "zh" else " " + s["descriptor"] + "."))
    img = {**OG, **({"src": g["image"], "alt": g.get("imageAlt", p["name"])} if g.get("image") else {})}
    return title, desc, img


def project_ld(c, k, url, desc, img):
    p, s = c["work"]["projects"][k], c["site"]
    d = {"@type": "CreativeWork", "@id": url, "name": p["name"], "url": url, "description": desc, "inLanguage": "en",
         "image": s["url"] + img["src"], "creator": provider(c)}
    if p["page"].get("app"):
        d["about"] = {"@type": "SoftwareApplication", "name": p["name"], **p["page"]["app"]}
    return d


def ai(c, P):
    """The BeiCare cover, taken apart (assets/hands.js): the hand of grains is the AI, the line is a person, the ball is a job. The words scroll over it."""
    V = c["ai"]
    D, E = V["do"], V["example"]
    two = lambda t, *at: next((esc(t[:t.index(w)]) + "<br>" + esc(t[t.index(w):].strip()) for w in at if t.find(w) > 0), esc(t))   # a large line in two, where it makes sense
    ask = "".join(f'<div><h3>{esc(q["q"])}</h3><p>{esc(q["a"])}</p></div>' for q in [{"q": V["when"]["h"], "a": V["when"]["p"]}, *V["ask"]])
    return f"""<main id="main">
  <div class="stay" aria-hidden="true"><canvas id="hands"></canvas></div>
  <div class="over">
  <section class="scr ai0"><h1 class="big1">{two(V['title'], " AI")}</h1><p class="txt1">{esc(V['lead'])}</p></section>
  <section class="pr"><div class="in"><h2 class="big1">{phrases(V['means']['h'])}</h2><p class="txt1">{esc(V['means']['p'])}</p></div></section>
  <section class="pr do"><div class="in"><h2 class="sr-only">{esc(D['h'])}</h2><ol class="jobs">{''.join(f'<li>{esc(t)}</li>' for t in D['steps'])}</ol></div></section>
  <section class="pr"><div class="in"><p class="big1">{two(V['closing'], " You", "你")}</p></div></section>
  <section class="pr ex"><div class="in"><h2 class="big1">{esc(E['h'])}</h2><p class="txt1">{esc(E['p'])}</p>
    <a class="seen" href="{local(c, E['href'])}"><span>{esc(E['link'])}</span><span class="arr" aria-hidden="true">→</span></a></div></section>
  </div>
  <section class="ask"><h2 class="big1">{phrases(V['askTitle'])}</h2><div>{ask}</div></section>
</main>"""


ROOMS = f'<link rel="stylesheet" href="/assets/rooms.css?v={VERSION}">\n<script src="/assets/rooms.js?v={VERSION}" defer></script>\n'   # services, studio and AI
PLATE = f'<script src="/assets/plate.js?v={VERSION}" defer></script>\n'
DEEP = f'<script src="/assets/liquid.js?v={VERSION}" defer></script>\n<script src="/assets/deep.js?v={VERSION}" defer></script>\n'   # before rooms.js: it takes the canvas first
HANDS = f'<script src="/assets/hands.js?v={VERSION}" defer></script>\n'
# what each discipline is shown with: the disc's face, and the work it comes from (no page of its own: only the name)
FACES = {
    "brand": ('<img src="/assets/work/m/disc-stillora-silver-1400.webp" alt="" fetchpriority="high">', "", ("Stillora", "/work/stillora/")),
    "product": ('<img src="/assets/work/m/disc-beicare-1400.webp" alt="">', "", ("BeiCare", "/work/beicare/")),
    "web": ('<img src="/assets/work/m/disc-floral-1400.webp" alt="">', "", ("stillora.co.nz", "https://stillora.co.nz/")),
    "motion": (f'<div class="shore" data-fly="/assets/work/stillora/fly.js?v={VERSION}"><img class="round" src="/assets/work/stillora/m/so-sea-round.webp" alt="" loading="lazy"><img class="still" src="/assets/work/stillora/m/so-21.webp" alt=""><video muted loop playsinline preload="none" data-poster="/assets/work/stillora/m/so-sea.webp" data-src="/assets/work/stillora/m/so-sea.mp4" tabindex="-1"></video></div>', "", ("Stillora", "/work/stillora/")),
    "photography": ("", "", None),
    "ai": ('<img src="/assets/work/m/disc-ai-1400.webp" alt="">', "", ("BeiCare", "/work/beicare/")),
    "skincare": ('<img src="/assets/img/brand-workshop/tray.jpg" alt="">', "", None),
}


def phrases(s):
    """Chinese has no spaces: a large line may only break after a comma or a full stop, where it fits."""
    if " " in s:
        return esc(s)
    return "".join(f'<span class="ph">{esc(t)}</span>' for t in re.findall(r"[^，。、]+[，。、]?", s))


def services(c, P):
    """One disc that stays on the screen (assets/rooms.js rolls it) and the disciplines that scroll past it."""
    V, L = c["services"], c["services"]["labels"]
    rows, faces = [], []
    for it in V["items"]:
        face, attr, seen = FACES[it["id"]]
        faces.append(f'<div class="f {it["id"] if face else "none"}"{attr}>{face}</div>')
        if it.get("work"):
            seen = it["work"]
        said = f'<span class="lbl">{esc(L["work"])}</span>' if L.get("work") and seen else ""
        if it.get("link"):
            link = f'<a class="seen" href="{esc(local(c, it["link"][1]))}"><span>{esc(it["link"][0])}</span><span class="arr" aria-hidden="true">→</span></a>'
        elif said:
            link = f'<p class="seen-in">{said}<a class="seen" href="{local(c, seen[1])}"><span>{seen[0]}</span><span class="arr" aria-hidden="true">→</span></a></p>'
        elif seen and seen[1]:
            link = f'<a class="seen" href="{seen[1] if seen[1].startswith("http") else local(c, seen[1])}"><span>{seen[0]}</span><span class="arr" aria-hidden="true">→</span></a>'
        elif seen:
            link = f'<p class="seen">{seen[0]}</p>'
        else:
            link = f'<a class="seen" href="{P}/contact/"><span>{esc(c["contact"]["write"])}</span><span class="arr" aria-hidden="true">→</span></a>'
        time = f'<dt>{esc(L["time"])}</dt><dd>{esc(it["time"])}</dd>' if L.get("time") and it.get("time") and not it.get("soon") else ""
        what = "".join(f'<p class="txt1">{whole(esc(t))}</p>' for t in ([it["what"]] if isinstance(it["what"], str) else it["what"]))
        tail = it.get("last") or it["name"].rpartition(" ")[2]   # stays on one line with the arrow
        name = f'<a href="{esc(local(c, it["href"]))}">{esc(it["name"].removesuffix(tail))}<span class="nb">{esc(tail)}<span class="arr" aria-hidden="true">&nbsp;→</span></span></a>' if it.get("href") else esc(it["name"]) if " " in it["name"] else f'<span class="nb">{esc(it["name"])}</span>'
        facts = f'<dl><dt>{esc(it["soon"] if it.get("soon") else L["get"])}</dt><dd>{whole(esc(it["get"]))}</dd>{time}</dl>' if it.get("get") else ""
        rows.append(f"""<li class="sv" id="{it['id']}"><div class="in"><h2 class="big1">{name}</h2>
    {what}
    {facts}
    {link}</div></li>""")
    doors = "".join(f"""<a class="door" href="{esc(local(c, w['href']))}"><b>{esc(w['name'])}<span class="arr" aria-hidden="true">→</span></b><span class="t">{esc(w['text'])}</span></a>""" for w in V.get("more", []))
    more = f"""<section class="doors">{doors}<figure><img src="/assets/img/brand-workshop/tray.jpg" width="1400" height="1750" alt="" loading="lazy"></figure></section>""" if doors else ""
    return f"""<main id="main">
  <h1 class="sr-only">{esc(V['title'])}</h1>
  <div class="stay" aria-hidden="true"><div id="wheel">{''.join(faces)}</div></div>
  <ul class="over">
  <li class="scr open"><p class="say1">{phrases(V['intro'])}</p></li>
  {chr(10).join(rows)}
  </ul>
  {more}
</main>"""


def studio(c, P):
    """The words scroll over one crowd of grains that does what they say (assets/rooms.js)."""
    V = c["studio"]
    prs = "".join(f'<section class="pr"><div class="in"><h2 class="big1">{phrases(p["name"])}</h2><p class="txt1">{esc(p["text"])}</p></div></section>' for p in V["principles"])
    return f"""<main id="main">
  <h1 class="sr-only">{esc(V['title'])}</h1>
  <div class="stay" aria-hidden="true"><canvas id="grains"></canvas></div>
  <div class="over">
  <section class="scr open"><p class="say1">{phrases(V['statement'])}</p></section>
  <section class="scr who"><div class="txt1">{''.join(f'<p>{whole(links(c, esc(t)))}</p>' for t in V['body'])}</div></section>
  {manifesto(V.get('manifesto'))}
  {prs}
  </div>
</main>"""


def manifesto(m):
    """The studio's short manifesto, between the introduction and the principles (where a language has one)."""
    if not m:
        return ""
    lines = "".join(f"<span>{esc(t)}</span>" for t in m["lines"])
    return f'<section class="manifesto"><p class="mf-lines">{lines}</p><p class="mf-text">{whole(esc(m["text"]))}</p></section>'


def privacy(c, P):
    V = c["privacy"]
    secs = "".join(
        f'<section class="pv-sec"><h2>{esc(s["h"])}</h2>{"".join(f"<p>{strong(esc(t))}</p>" for t in s["p"])}</section>'
        for s in V["sections"])
    return f"""<main id="main" class="wrap privacy">
  {back(c, P + '/')}
  <h1 class="page-title">{esc(V['title'])}</h1>
  <p class="lead">{esc(V['lead'])}</p>
  <p class="pv-updated">{esc(V['updated'])}</p>
  <div class="pv-body">{secs}</div>
</main>"""


def contact(c, P):
    """One screen: what to tell, and where. The plate beside it (plate.js) answers to the three things."""
    V, s = c["contact"], c["site"]
    m = s["email"]
    user, dom = m.split("@")
    three = "".join(f"<li>{esc(x)}</li>" for x in V["three"])
    three = f'<ol class="three">{three}</ol>' if len(V["three"]) > 1 else f'<p class="three">{esc(V["three"][0])}</p>'
    return f"""<main id="main">
  <div class="stay" aria-hidden="true"><canvas id="plate"></canvas></div>
  <div class="over">
    <section class="tell"><div class="in">
      <h1 class="big1">{phrases(V['h'])}</h1>
      {three}
      <p class="write"><a class="mail" href="mailto:{esc(m)}"><span>{esc(user)}</span><span>@{esc(dom)}</span></a></p>
      <p class="after"><button type="button" id="copyMail" data-email="{esc(m)}" data-done="{esc(V['copied'])}" hidden>{esc(V['copy'])}</button><span>{esc(V['reply'])}</span><span>{esc(s['place'])}</span></p>
    </div></section>
  </div>
</main>"""


def not_found(c, P):
    V = c["notFound"]
    return f"""<main id="main" class="wrap nf">
  <p class="kicker">404</p>
  <h1 class="page-title">{esc(V['title'])}</h1>
  <p class="lead">{esc(V['text'])}</p>
  <a class="btn" href="{P}/">{esc(V['home'])} <span aria-hidden="true">→</span></a>
</main>"""


# ---------------------------------------------------------------- build

def write(rel, text):
    out = ROOT / rel
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(text, encoding="utf-8")
    return rel


def whole(s):
    """Words that must not break across two lines, and Chinese lines that have no comma to break at."""
    for w in ("e-commerce", "UX/UI 设计", "Oeuvre 是一家"):
        s = s.replace(w, f'<span class="nb">{w}</span>')
    for a, z in (("融入", "网站"), ("新西兰奥克兰的", "创意"), ("寻找", "切实"), ("我们在意", "人们")):
        s = s.replace(a + z, f"{a}<wbr>{z}")
    return s


def said(i):
    """What a discipline is, in one run of text."""
    return " ".join([i["what"]] if isinstance(i["what"], str) else i["what"]) + (" " + i["get"] if i.get("get") else "")


def llms(c):
    """llms.txt: the facts of the site in plain text, for assistants that ask for it."""
    s, U = c["site"], c["site"]["url"]
    V, W, A = c["services"], c["work"], c["ai"]
    svc = " ".join(f"{i['name']}: {said(i)}" for i in V["items"])
    work_rows = "\n".join(f"  - [{p['name']}]({U}/work/{k}/): {p['line']} {p.get('about', '')}".rstrip() if p.get("page") is not None else f"  - {p['name']}: {p['line']} {p.get('about', '')}".rstrip()
                          for k, p in ((k, W["projects"][k]) for k in W["order"]))
    names = "\n".join(f"- {l['name']}: {U}/{'' if l['code'] == 'en' else l['code'] + '/'}" for l in c["languages"] if l["ready"])
    return f"""# {s['name']}

> {s['descriptor']}. {s['statement']} {s['support']}

Note: "Oeuvre" is the studio's name (from the French word œuvre, "a body of work"). It is a design studio in New Zealand, not an art archive, and not related to other companies called Oeuvre. {s['legal']}

## What we do

- [Services]({U}/services/): {svc}
- [{A['title']}]({U}/services/ai/): {A['lead']} {A['means']['p']} {A['example']['p']}
- [Brand Workshop]({U}/services/brand-workshop/): for people who want their own skincare brand, from idea to shelf: range planning, formulation and samples, brand design, packaging, website and content, production and delivery.

## Selected work

- [Work]({U}/work/): {W['metaDescription']}
{work_rows}

## About and contact

- [Studio]({U}/studio/): {' '.join(text(t) for t in c['studio']['body'])}
- [Contact]({U}/contact/): {s['email']}. {c['contact']['reply']}
- [Privacy]({U}/privacy/): what the site collects and why.

## Languages

{names}
"""


def dated(pages):
    """The date each address last changed in what a reader sees. Kept in content/lastmod.json, so a build alone changes no date."""
    f = CONTENT / "lastmod.json"
    old = json.loads(f.read_text(encoding="utf-8")) if f.exists() else {}
    new = {}
    for url, rel in pages:
        h = (ROOT / rel).read_text(encoding="utf-8")
        seen = re.findall(r"<title>.*?</title>|<meta name=\"description\"[^>]*>|<body.*</body>", h, re.S)
        mark = hashlib.sha1(text(" ".join(re.sub(r"<(script|style).*?</\1>", "", x, flags=re.S).replace("<meta", "").replace("content=", "") for x in seen)).encode()).hexdigest()[:12]
        was = old.get(url, {})
        new[url] = was if was.get("mark") == mark else {"mark": mark, "date": datetime.date.today().isoformat()}
    f.write_text(json.dumps(new, indent=1) + "\n", encoding="utf-8")
    return {u: v["date"] for u, v in new.items()}


def build():
    en = json.loads((CONTENT / "en.json").read_text(encoding="utf-8"))
    U = en["site"]["url"]
    ready = [l["code"] for l in en["languages"] if l["ready"]]
    for k, p in en["work"]["projects"].items():
        if p.get("page") is not None:
            LANGS[f"/work/{k}/"] = tuple(ready)              # every language has the address (the row speaks it), see page.languages for the text
    written, listed = [], []
    for code in ready:
        c = en if code == "en" else merge(en, json.loads((CONTENT / f"{code}.json").read_text(encoding="utf-8")))
        P = "" if code == "en" else f"/{code}"
        base = "" if code == "en" else f"{code}/"
        here = lambda path: U + P + path

        def put(path, pid, section, key, body, **more):
            """key = the part of the content file with title, metaTitle and metaDescription."""
            V = c[key] if key else c["site"]
            desc = V.get("metaDescription") or shorten(V.get("lead") or V.get("intro") or V["description"])
            rel = base + path.lstrip("/") + "index.html"
            written.append(write(rel, page(c, path=path, page_id=pid, section=section, title=V.get("metaTitle", V.get("title", "")),
                                           description=desc, body=body, **more)))
            listed.append((here(path), rel))

        top = lambda key: (c[key]["title"], here(f"/{key}/"))
        put("/", "home", "", None, home(c, P))
        put("/work/", "show", "work", "work", work(c), crumbs=[top("work")], head=WORK_CSS)
        for k in c["work"]["order"]:
            if c["work"]["projects"][k].get("page") is None:
                continue
            path, own = f"/work/{k}/", c["work"]["projects"][k]["page"].get("languages", ["en"])
            title, desc, img = project_head(c, k)
            url = U + (P if code in own else "") + path
            rel = base + path.lstrip("/") + "index.html"
            by_itself = (CONTENT / "pages" / f"{k}.html").exists()
            whole = page(c, path=path, page_id="show", section="work", title=title, description=desc, body="" if by_itself else work(c, k), own=own, image=img, head=WORK_CSS,
                         crumbs=[top("work"), (c["work"]["projects"][k]["name"], url)], extra=[project_ld(c, k, url, desc, img)])
            written.append(write(rel, alone(c, k, whole) if by_itself else whole))
            if code in own:
                listed.append((url, rel))
        svc = [service(c, i["name"], said(i), here("/services/") + "#" + i["id"]) for i in c["services"]["items"] if not i.get("soon")]
        put("/services/", "services", "services", "services", services(c, P), crumbs=[top("services")], extra=svc, head=ROOMS)
        if code in LANGS["/services/ai/"]:
            V = c["ai"]
            put("/services/ai/", "ai", "services", "ai", ai(c, P), own=LANGS["/services/ai/"], head=ROOMS + HANDS, crumbs=[top("services"), (V["title"], here("/services/ai/"))],
                extra=[service(c, V["title"], V["metaDescription"], here("/services/ai/"), serviceType=V["service"])])
        put("/studio/", "studio", "studio", "studio", studio(c, P), crumbs=[top("studio")], head=DEEP + ROOMS)
        put("/contact/", "contact", "contact", "contact", contact(c, P), crumbs=[top("contact")], head=ROOMS + PLATE)
        put("/privacy/", "privacy", "", "privacy", privacy(c, P), crumbs=[top("privacy")])
        listed.append((here("/services/brand-workshop/"), base + "services/brand-workshop/index.html"))     # kept by hand
        # a 404 per language; the server shows /zh/404.html for missing pages under /zh/ (zh/.htaccess)
        written.append(write(base + "404.html", page(c, path="/404.html", page_id="notfound", section="", title="404", description=c["notFound"]["text"], body=not_found(c, P))))
        if code != "en":
            written.append(write(base + ".htaccess", f"ErrorDocument 404 /{code}/404.html\n"))
    when = dated(listed)
    rows = "\n".join(f"  <url><loc>{esc(u)}</loc><lastmod>{when[u]}</lastmod></url>" for u, _ in listed)
    written.append(write("sitemap.xml", f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{rows}\n</urlset>\n'))
    written.append(write("robots.txt", f"User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: {U}/sitemap.xml\n"))
    written.append(write("llms.txt", llms(en)))
    print("\n".join(written))


if __name__ == "__main__":
    build()

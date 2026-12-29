#!/usr/bin/env python3
"""Build the Oeuvre site as plain static files from content/<lang>.json.

    python3 tools/build.py

Writes index.html, work/…, services/, studio/, contact/, 404.html, sitemap.xml at the repo root.
English lives at the root. A finished translation (content/zh.json, content/mi.json with "ready": true in
the languages list) is written under /zh/ or /mi/; missing keys fall back to English.
"""
import html
import json
import os
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content"
VERSION = "20261106c"  # bump to bust caches of css/js
# the sound toggle: a speaker; off = a small cross, on = three bars as waves (css animates them)
SOUND_ICON = ('<svg class="spk" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" focusable="false">'
              '<path d="M3.5 7.6h2.8L10 4.4v11.2l-3.7-3.2H3.5z" fill="currentColor"/>'
              '<path class="x" d="M13 8.2l3.6 3.6M16.6 8.2L13 11.8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>'
              '</svg><span class="snd" aria-hidden="true"><i></i><i></i><i></i></span>')


# Latin: Inter Tight + Geist Mono. Chinese pages add Noto Sans SC (思源黑体): 900 for menus and titles, 300 for the rest,
# with Inter Tight's heavy weights so Latin words in those titles match
FONTS = "https://fonts.googleapis.com/css2?family=Inter+Tight:wght@300;400;500;600&amp;family=Geist+Mono:wght@300;400&amp;display=swap"
FONTS_ZH = ("https://fonts.googleapis.com/css2?family=Inter+Tight:wght@300;400;500;600;800;900&amp;family=Geist+Mono:wght@300;400"
            "&amp;family=Noto+Sans+SC:wght@300;900&amp;display=swap")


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


def image_size(src):
    """Real pixel size of an image under the repo (keeps width/height attributes honest)."""
    p = ROOT / src.lstrip("/")
    if not p.exists():
        return None
    try:
        out = subprocess.run(["sips", "-g", "pixelWidth", "-g", "pixelHeight", str(p)], capture_output=True, text=True).stdout
        w = int(re.search(r"pixelWidth: (\d+)", out).group(1))
        h = int(re.search(r"pixelHeight: (\d+)", out).group(1))
        return w, h
    except Exception:
        return None


def fix_sizes(img):
    if img and img.get("src"):
        size = image_size(img["src"])
        if size:
            img["w"], img["h"] = size
    return img


# ---------------------------------------------------------------- shell

def jsonld(c, page_id, canonical, full_title, description):
    """Structured data from facts already on the site: name, legal name, url, email, Auckland, services."""
    s = c["site"]
    org = {"@type": "Organization", "@id": s["url"] + "/#org", "name": s["name"], "url": s["url"] + "/",
           "legalName": "BNB Management Consulting Ltd", "email": s["email"],
           "logo": s["url"] + "/assets/favicon.svg", "image": s["url"] + "/assets/og.png",
           "description": s.get("metaDescription", s["description"]),
           "areaServed": {"@type": "Country", "name": "New Zealand"},
           "location": {"@type": "Place", "address": {"@type": "PostalAddress", "addressLocality": "Auckland", "addressCountry": "NZ"}},
           "knowsAbout": [i["name"] for i in c["services"]["items"] if not i.get("soon")]}
    if s.get("sameAs"):
        org["sameAs"] = s["sameAs"]
    if page_id == "home":
        graph = [org, {"@type": "WebSite", "@id": s["url"] + "/#site", "url": s["url"] + "/", "name": s["name"],
                       "inLanguage": c["htmlLang"], "publisher": {"@id": s["url"] + "/#org"}}]
    else:
        crumbs = [("Home", s["url"] + "/")]
        if page_id != "notfound":
            crumbs.append((full_title.split(" — ")[0], canonical))
        graph = [{"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": i + 1, "name": n, "item": u} for i, (n, u) in enumerate(crumbs)]}]
        if page_id == "services":
            graph.append({"@type": "ItemList", "itemListElement": [
                {"@type": "ListItem", "position": i + 1, "item": {"@type": "Service", "name": it["name"], "description": it["what"],
                 "provider": {"@id": s["url"] + "/#org"}, "areaServed": "NZ"}}
                for i, it in enumerate([x for x in c["services"]["items"] if not x.get("soon")])]})
    return '<script type="application/ld+json">' + json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/") + "</script>"


def page(c, *, lang_prefix, path, page_id, section, title, description, body, body_class="", alternates=()):
    s = c["site"]
    full_title = s.get("homeTitle", s["name"]) if page_id == "home" else (title if s["name"] in title else f"{title} — {s['name']}")
    canonical = s["url"] + path
    langs = []
    cur_label = next((l["label"] for l in c["languages"] if l["code"] == c["lang"]), c["lang"].upper())
    for l in c["languages"]:
        if l.get("hidden"):                       # e.g. 中 while the Chinese site is off: no chip, no link
            continue
        cur = l["code"] == c["lang"]
        if l["ready"]:
            href = ("/" if l["code"] == "en" else f"/{l['code']}/") + path.lstrip("/")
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
{'<meta name="robots" content="noindex">' if page_id == "notfound" else ""}
<link rel="canonical" href="{esc(canonical)}">
{alt_links}
<meta property="og:type" content="website">
<meta property="og:site_name" content="{esc(s['name'])}">
<meta property="og:title" content="{esc(full_title)}">
<meta property="og:description" content="{esc(description)}">
<meta property="og:url" content="{esc(canonical)}">
<meta property="og:locale" content="{esc(c.get('ogLocale', c['htmlLang'].replace('-', '_')))}">
<meta property="og:image" content="{esc(s['url'])}/assets/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{esc(s.get('ogAlt', s['name']))}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(full_title)}">
<meta name="twitter:description" content="{esc(description)}">
<meta name="twitter:image" content="{esc(s['url'])}/assets/og.png">
<meta name="theme-color" content="#000000">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Oeuvre">
<link rel="manifest" href="/assets/site.webmanifest">
{jsonld(c, page_id, canonical, full_title, description)}
{clarity(s)}
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preload" as="style" href="{FONTS_ZH if c['lang'] == 'zh' else FONTS}" onload="this.onload=null;this.rel='stylesheet'">
<noscript><link rel="stylesheet" href="{FONTS_ZH if c['lang'] == 'zh' else FONTS}"></noscript>
<link rel="stylesheet" href="/assets/site.css?v={VERSION}">
<script>(function(d){{d.className=d.className.replace('no-js','js');try{{if(sessionStorage.getItem('oeuvre-iris')&&!matchMedia('(prefers-reduced-motion: reduce)').matches)d.className+=' arriving'}}catch(e){{}}{"try{if(!sessionStorage.getItem('oeuvre-intro')||/[?&]intro(&|$)/.test(location.search))d.className+=' intro'}catch(e){}" if page_id == 'home' else ''}}})(document.documentElement)</script>
<script src="/assets/site.js?v={VERSION}" defer></script>
</head>
<body class="p-{page_id} {body_class}" data-page="{page_id}" data-section="{esc(section)}">
<a class="skip" href="#main">{esc(s['skip'])}</a>
<header class="bar">
  <a class="mark" href="{lang_prefix or '/'}" aria-label="{esc(s['name'])} — {esc(s['home'])}">{esc(s['name'])}</a>
  {mini}
  {'<button class="snd-btn" type="button" id="soundToggle" aria-pressed="false" aria-label="' + esc(s['sound_on']) + '" data-on="' + esc(s['sound_off']) + '" data-off="' + esc(s['sound_on']) + '">' + SOUND_ICON + '</button>\n  <button class="chip" type="button" id="indexToggle" aria-pressed="false" data-on="' + esc(s['float']) + '" data-off="' + esc(s['index']) + '"' + (' data-hover="' + esc(s['indexHover']) + '"' if s.get('indexHover') else '') + '>' + esc(s['index']) + '</button>' if page_id == 'home' else ''}
</header>
{body}
{cta(c, lang_prefix) if page_id not in ("home", "contact", "notfound") else ""}
<footer class="foot">
  <p class="foot-legal">{esc(s['legal'])} <a class="foot-link" href="{lang_prefix}/privacy/">{esc(c['privacy']['link'])}</a></p>
  <details class="langs"><summary aria-label="{esc(s['languages'])}: {esc(cur_label)}">{esc(cur_label)}</summary><div class="lang-menu" role="group" aria-label="{esc(s['languages'])}">{''.join(langs)}</div></details>
</footer>
<canvas id="iris" aria-hidden="true"></canvas>
<div id="live" class="sr-only" aria-live="polite"></div>
</body>
</html>
"""


def cta(c, P):
    s = c["site"]
    return (f'<aside class="cta wrap"><p class="kicker">{esc(s["ctaLead"])}</p>'
            f'<a class="cta-link" href="{P}/contact/"><span>{esc(s["ctaLink"])}</span><span class="arr" aria-hidden="true">→</span></a></aside>')


def back(c, href):
    return f'<a class="back" href="{esc(href)}"><span aria-hidden="true">←</span> {esc(c["site"]["back"])}</a>'


def figure(img, cls="", eager=False):
    """An image that the script turns into halftone dots, then resolves into the photo."""
    if img.get("kind") and not img.get("src"):
        cap = f'<figcaption>{esc(img["caption"])}</figcaption>' if img.get("caption") else ""
        return (f'<figure class="ht ph {cls}" data-kind="{esc(img["kind"])}">'
                f'<canvas role="img" aria-label="{esc(img["alt"])}"></canvas>{cap}</figure>')
    fit = img.get("fit", "cover")
    g = " graphic" if img.get("graphic") else ""
    w, h = img.get("w", 1600), img.get("h", 1000)
    ratio = w / h
    shape = "tall" if ratio < 0.8 else ("wide" if ratio > 1.9 else "")
    return (f'<figure class="ht fit-{fit}{g} {shape} {cls}" style="--ar:{w}/{h}">'
            f'<img src="{esc(img["src"])}" alt="{esc(img["alt"])}" width="{w}" height="{h}" '
            f'{"fetchpriority=\"high\"" if eager else "loading=\"lazy\""} decoding="async"></figure>')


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


def work_index(c, P):
    W = c["work"]
    rows = []
    detail = W.get("publishDetail", True)         # false: the project detail pages are off the site until the new design is ready
    for i, p in enumerate(W["projects"]):
        tag, href = ("a", f' href="{P}/work/{p["slug"]}/"') if detail else ("div", "")
        rows.append(f"""<li><{tag} class="row"{href} data-src="{esc(p['hero']['src'])}" data-fit="{esc(p['hero'].get('fit', 'cover'))}"{' data-graphic' if p['hero'].get('graphic') else ''}>
  <span class="n">0{i + 1}</span><span class="nm">{esc(p['name'])}</span>
  <span class="meta">{' · '.join(esc(t) for t in p['tags'])} <span class="yr">— {esc(p['year'])}</span></span>
  <span class="oc">{esc(p['outcome'])}</span></{tag}></li>""")
    return f"""<main id="main" class="wrap">
  {back(c, P + '/')}
  <h1 class="page-title" data-count="{len(W['projects']):02d}">{esc(W['title'])}</h1>
  <p class="lead">{esc(W['intro'])}</p>
  <ol class="work-list">{''.join(rows)}</ol>
  <canvas id="preview" aria-hidden="true"></canvas>
</main>"""


def case(c, P, i):
    W, L = c["work"], c["work"]["labels"]
    p = W["projects"][i]
    nx = W["projects"][(i + 1) % len(W["projects"])]
    link = (f'<div><span>{esc(L["visit"])}</span><b><a href="{esc(p["link"]["href"])}" rel="noopener" target="_blank">{esc(p["link"]["label"])} ↗</a></b></div>'
            if p.get("link") else "")
    gallery = "".join(figure(g, g.get("span", "half")) for g in p["gallery"])
    return f"""<main id="main">
<article class="wrap case">
  {back(c, P + '/work/')}
  <header class="case-head">
    <p class="kicker">{esc(W['title'])} / 0{i + 1}</p>
    <h1 class="page-title">{esc(p['name'])}</h1>
    <p class="lead">{esc(p['outcome'])}</p>
    <div class="case-meta">
      <div><span>{esc(L['sector'])}</span><b>{esc(p['sector'])}</b></div>
      <div><span>{esc(L['role'])}</span><b>{' · '.join(esc(t) for t in p['tags'])}</b></div>
      <div><span>{esc(L['year'])}</span><b>{esc(p['year'])}</b></div>
      {link}
    </div>
  </header>
  {figure(p['hero'], 'hero', eager=True)}
  <section class="cols"><h2>{esc(L['brief'])}</h2><p class="big">{esc(p['brief'])}</p></section>
  <section class="cols"><h2>{esc(L['did'])}</h2><ol class="steps">{''.join(f'<li>{esc(d)}</li>' for d in p['did'])}</ol></section>
  <div class="gallery n{len(p['gallery'])}">{gallery}</div>
  <section class="cols"><h2>{esc(L['result'])}</h2><p class="big">{esc(p['result'])}</p></section>
  <a class="next" href="{P}/work/{nx['slug']}/"><span>{esc(W['next'])}</span><strong>{esc(nx['name'])}</strong><em>{esc(nx['outcome'])}</em></a>
</article>
</main>"""


def services(c, P):
    V, L = c["services"], c["services"]["labels"]
    rows = []
    for i, it in enumerate(V["items"]):
        soon = f' <span class="tag">{esc(it["soon"])}</span>' if it.get("soon") else ""
        cta = f' <a href="{P}/contact/">{esc(c["contact"]["write"])} →</a>' if it.get("soon") else ""
        rows.append(f"""<li class="svc{' soon' if it.get('soon') else ''}" id="{it['id']}">
  <details>
    <summary><span class="n">0{i + 1}</span><span class="sn">{esc(it['name'])}{soon}</span><span class="pm" aria-hidden="true"></span></summary>
    <div class="svc-body">
      <div><h3>{esc(L['what'])}</h3><p>{esc(it['what'])}</p></div>
      <div><h3>{esc(L['get'])}</h3><p>{esc(it['get'])}{cta}</p></div>
      <div><h3>{esc(L['time'])}</h3><p>{esc(it['time'])}</p></div>
    </div>
  </details>
</li>""")
    return f"""<main id="main" class="wrap">
  {back(c, P + '/')}
  <h1 class="page-title">{esc(V['title'])}</h1>
  <p class="lead">{esc(V['intro'])}</p>
  <ul class="svc-list">{''.join(rows)}</ul>
  {workshop(V.get("workshop"), P)}
  <p class="closing">{esc(V['closing'])}</p>
</main>"""


def workshop(w, P):
    """A link out to the Brand Workshop page (a separate, light-coloured page kept by hand)."""
    if not w:
        return ""
    return (f'<a class="workshop" href="{P}{esc(w["href"])}"><span class="k">{esc(w["kicker"])}</span>'
            f'<span class="wn">{esc(w["name"])}</span><span class="wt">{esc(w["text"])}</span>'
            f'<span class="arr" aria-hidden="true">→</span></a>')


def studio(c, P):
    V = c["studio"]
    st = V["statement"]
    # word by word; Chinese has no spaces, so it lights up character by character
    words = (" ".join(f"<span>{esc(w)}</span>" for w in st.split(" ")) if " " in st
             else "".join(f"<span>{esc(ch)}</span>" for ch in st))
    return f"""<main id="main" class="wrap">
  {back(c, P + '/')}
  <h1 class="page-title">{esc(V['title'])}</h1>
  <p class="statement-big">{words}</p>
  <div class="studio-body">{''.join(f'<p>{esc(t)}</p>' for t in V['body'])}</div>
  {manifesto(V.get('manifesto'))}
  <h2 class="label">{esc(V['principlesTitle'])}</h2>
  <div class="principles">{''.join(f'<div><span class="n">0{i + 1}</span><h3>{esc(p["name"])}</h3><p>{esc(p["text"])}</p></div>' for i, p in enumerate(V['principles']))}</div>
  <p class="legal">{esc(c['site']['legal'])}<br>{esc(c['site']['place'])}</p>
</main>"""


def manifesto(m):
    """The studio's short manifesto, between the introduction and the principles (where a language has one)."""
    if not m:
        return ""
    lines = "".join(f"<span>{esc(t)}</span>" for t in m["lines"])
    return f'<section class="manifesto"><p class="mf-lines">{lines}</p><p class="mf-text">{esc(m["text"])}</p></section>'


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
    V, s = c["contact"], c["site"]
    m = s["email"]
    user, dom = m.split("@")
    return f"""<main id="main" class="wrap">
  {back(c, P + '/')}
  <h1 class="page-title">{esc(V['title'])}</h1>
  <p class="lead">{esc(V['lead'])}</p>
  <a class="mail" href="mailto:{esc(m)}"><span>{esc(user)}</span><span>@{esc(dom)}</span></a>
  <div class="contact-actions">
    <a class="btn" href="mailto:{esc(m)}">{esc(V['write'])} <span aria-hidden="true">→</span></a>
    <button class="btn ghost" type="button" id="copyMail" data-email="{esc(m)}" data-done="{esc(V['copied'])}" hidden>{esc(V['copy'])}</button>
  </div>
  <p class="contact-note">{esc(V['reply'])}<br>{esc(s['place'])}</p>
</main>"""


def not_found(c, P):
    V = c["notFound"]
    return f"""<main id="main" class="wrap nf">
  <p class="kicker">404</p>
  <h1 class="page-title">{esc(V['title'])}</h1>
  <p class="lead">{esc(V['text'])}</p>
  <a class="btn" href="{P or '/'}">{esc(V['home'])} <span aria-hidden="true">→</span></a>
</main>"""


# ---------------------------------------------------------------- build

def write(rel, text):
    out = ROOT / rel
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(text, encoding="utf-8")
    return rel


def build():
    en = json.loads((CONTENT / "en.json").read_text(encoding="utf-8"))
    for p in en["work"]["projects"]:
        fix_sizes(p["hero"])
        for g in p["gallery"]:
            fix_sizes(g)
    ready = [l["code"] for l in en["languages"] if l["ready"]]
    written, urls = [], []
    for code in ready:
        c = en if code == "en" else merge(en, json.loads((CONTENT / f"{code}.json").read_text(encoding="utf-8")))
        P = "" if code == "en" else f"/{code}"
        base = "" if code == "en" else f"{code}/"

        def alts(path):
            return [(l, en["site"]["url"] + ("/" if l == "en" else f"/{l}/") + path.lstrip("/")) for l in ready] + \
                   [("x-default", en["site"]["url"] + path)]

        pages = [
            ("index.html", "/", "home", "", c["site"]["name"], c["site"].get("metaDescription", c["site"]["description"]), home(c, P)),
            ("work/index.html", "/work/", "work", "work", c["work"].get("metaTitle", c["work"]["title"]), c["work"]["metaDescription"], work_index(c, P)),
        ]
        for i, p in enumerate(c["work"]["projects"] if c["work"].get("publishDetail", True) else []):
            pages.append((f"work/{p['slug']}/index.html", f"/work/{p['slug']}/", "case", "work", p["name"], p["outcome"], case(c, P, i)))
        pages += [
            ("services/index.html", "/services/", "services", "services", c["services"].get("metaTitle", c["services"]["title"]), c["services"]["metaDescription"], services(c, P)),
            ("studio/index.html", "/studio/", "studio", "studio", c["studio"].get("metaTitle", c["studio"]["title"]), c["studio"]["metaDescription"], studio(c, P)),
            ("contact/index.html", "/contact/", "contact", "contact", c["contact"].get("metaTitle", c["contact"]["title"]), c["contact"]["metaDescription"], contact(c, P)),
            ("privacy/index.html", "/privacy/", "privacy", "", c["privacy"].get("metaTitle", c["privacy"]["title"]), c["privacy"]["metaDescription"], privacy(c, P)),
        ]
        for rel, path, pid, section, title, desc, body in pages:
            urls.append(en["site"]["url"] + P + path)
            if base + rel == "work/index.html":        # kept by hand: the row of discs and the BeiCare page (assets/work/)
                continue
            written.append(write(base + rel, page(c, lang_prefix=P, path=path, page_id=pid, section=section, title=title,
                                                  description=desc, body=body, alternates=alts(path))))
        # a 404 per language; the server shows /zh/404.html for missing pages under /zh/ (zh/.htaccess)
        written.append(write(base + "404.html", page(c, lang_prefix=P, path=P + "/404.html", page_id="notfound", section="",
                                                     title="404", description=c["notFound"]["text"], body=not_found(c, P))))
        if code != "en":
            written.append(write(base + ".htaccess", f"ErrorDocument 404 /{code}/404.html\n"))
    urls.append(en["site"]["url"] + "/services/brand-workshop/")      # hand-kept pages
    urls.append(en["site"]["url"] + "/zh/services/brand-workshop/")
    urls.append(en["site"]["url"] + "/mi/services/brand-workshop/")
    sitemap = "\n".join(f"  <url><loc>{esc(u)}</loc><lastmod>{__import__('datetime').date.today().isoformat()}</lastmod></url>" for u in urls)
    written.append(write("sitemap.xml", f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{sitemap}\n</urlset>\n'))
    written.append(write("robots.txt", f"User-agent: *\nAllow: /\nDisallow: /proto/\nDisallow: /tools/\nSitemap: {en['site']['url']}/sitemap.xml\n"))
    print("\n".join(written))


if __name__ == "__main__":
    build()

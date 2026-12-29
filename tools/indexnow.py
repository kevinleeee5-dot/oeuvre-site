#!/usr/bin/env python3
"""Tell Bing and the other IndexNow engines which addresses changed. Run once after a release is live:

    python3 tools/indexnow.py             every address that changed on the latest date in content/lastmod.json
    python3 tools/indexnow.py --dry       only show them

The key is public by design: the engine reads it from https://oeuvre.co.nz/<key>.txt to see that the site asked.
Google does not take part; it reads sitemap.xml.
"""
import json
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
KEY = "ed61ffa80bcff52ad299a082e741d940"

if __name__ == "__main__":
    when = json.loads((ROOT / "content/lastmod.json").read_text(encoding="utf-8"))
    last = max(v["date"] for v in when.values())
    urls = [u for u, v in when.items() if v["date"] == last]
    print(last, *urls, sep="\n  ")
    if "--dry" not in sys.argv:
        body = json.dumps({"host": "oeuvre.co.nz", "key": KEY, "keyLocation": f"https://oeuvre.co.nz/{KEY}.txt", "urlList": urls}).encode()
        r = urllib.request.Request("https://api.indexnow.org/indexnow", data=body, headers={"Content-Type": "application/json; charset=utf-8"})
        with urllib.request.urlopen(r, timeout=30) as a:
            print("answer", a.status, "(200 or 202 is good)")

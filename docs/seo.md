# Search and AI search

Everything a search engine or an assistant reads is made from `content/`. There is no separate admin page: these files are the back end, and `docs/`, `tools/` and `content/` answer 404 on the live site.

## Change or add something

1. Edit `content/en.json` (and `zh.json`, `mi.json`; a missing key falls back to English).
2. `python3 tools/build.py` writes every page, `sitemap.xml`, `robots.txt` and `llms.txt`.
3. `python3 tools/seo_check.py` must end with `CLEAN`.
4. Release. Then `python3 tools/seo_check.py --live` and `python3 tools/indexnow.py`.

`services/brand-workshop/` (three languages) is still kept by hand; the check covers it too.

## What is automatic, and how to override it

| | Automatic | Override in the content file |
|---|---|---|
| Title | page title, then "\| Oeuvre" | `metaTitle` |
| Description | the first whole sentences of the page | `metaDescription` |
| Share picture | `/assets/og.png` | `page.image`, `page.imageAlt` (projects) |
| Heading of a project | name and line | `page.h1` |
| Languages of a text | projects: English only, the text is one file; pages: all that are ready | `page.languages` (projects), `LANGS` in `build.py` (pages) |
| Canonical, hreflang, breadcrumb, structured data, sitemap, llms.txt | always from the same data | not needed |
| Date in the sitemap | changes only when the words of the page change (`content/lastmod.json`) | not needed |

## A new project

Add it to `work.projects` and `work.order`: `name`, `line`, and a cover `assets/work/m/disc-<id>.webp` (about 2000 px; add `-960` and `-1400` versions beside it, they are found by name). That is a cover without a page.

To give it a page, add `"page": {}` (or with the overrides above), put its text in `content/work/<id>.html`, and write its moving version in `assets/work/<id>.js` (and `<id>.css`; both are loaded by name) with `body()`, `mount()`, `step()` and `off()` like `beicare.js`, and name it in `CASES` in `assets/work/show.js`. The address, title, description, structured data, sitemap and llms.txt follow by themselves.

## Rules

- Say only what is true and can be checked. No invented numbers, clients, awards, reviews or "best". Structured data repeats what the page says.
- One question, one page. No pages made only for a keyword or a suburb.
- The studio is described the same way everywhere, also on outside profiles: `site.descriptor`, "Oeuvre, a brand and digital studio in Auckland, New Zealand".
- When a fact changes, change `api/persona.php` too: the figure on the home page says it aloud.
- Text that matters is in the page itself, not only drawn by script.

## Every month (about 20 minutes)

- Search Console: Pages (anything dropped?), Performance (which words bring people?), Core Web Vitals.
- Bing Webmaster Tools: the same, and AI Performance, which shows where Copilot quoted the site.
- Ask ChatGPT, Gemini and Perplexity the same four questions, three times each, and note who is named and which pages are quoted: creative studios in Auckland; brand design companies in Auckland; interactive website teams in Auckland; who helps small businesses in New Zealand with AI. One answer proves little, the share over months does.

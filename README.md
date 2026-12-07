# Sergey Fedorov — portfolio site

Personal site of a product designer: cases, archive, artifacts, publications
and contacts.

**Live site:** https://fedoroj.github.io/

*Русская версия: [README.ru.md](README.ru.md).*

A static site with no bundler, frameworks or dependencies: plain HTML, CSS and
JS. Content lives in Markdown and is read at runtime, so a new case or a text
edit requires no code changes.

## What is inside

- **Content apart from code.** Home copy and media paths live in `site.md`;
  case articles live in `cases/<slug>/<slug>-case.md`.
- **Two themes.** Light and dark, chosen by the visitor's local time by default;
  a manual choice is remembered until the tab closes.
- **Two languages.** Russian and English; the switch updates copy, the tab
  title and meta descriptions without a reload.
- **Media that respects traffic.** Posters instead of eager video, lazy frames,
  a deferred "video about me", separate crops for phones.
- **Accessibility and reduced motion.** Interface animations and sounds are
  disabled under the system `prefers-reduced-motion` setting; without JS a
  `<noscript>` version keeps the name, cases and contacts.
- **CI checks.** Every push validates links, resource versions and forbidden
  things such as WebP.

## Run locally

Do not open `index.html` by double-clicking: content is loaded with `fetch`,
which browsers block over `file://`. A local server is required.

```bash
# from the repository root
python3 -m http.server 8000
# then open http://127.0.0.1:8000/
```

On macOS you can simply double-click `Запустить сайт.command`; it starts the
same kind of server.

## Structure

```
index.html              page shell, loads css and js
404.html                page for unknown addresses
site.md                 home content: texts, media, list of cases
cases/<slug>/           case article and its assets
css/                    reset, variables, base, layout, main
js/                     content loading, cards, dialogs, theme, sounds
assets/                 fonts, images, video, logos, vendor
build_index.py          css/js/font versions, Open Graph, sitemap, video manifest
subset_fonts.py         rebuilds font subsets
scripts/check_site.py   pre-publish checks
.github/workflows/      CI on every push
AGENTS.md               detailed project rules
```

## Editing content

1. Home copy lives in `site.md`. Every table row is a field; texts are pairs
   `Русский | English`, and an empty English cell means "use Russian".
2. A new case is a folder `cases/<slug>/` with an article and assets plus a
   `### Кейс: <slug>` block in `site.md`.
3. Media: JPEG, PNG, GIF, MP4, WebM. WebP is not used. Guidance: JPG up to
   1400 px and 150–250 KB, GIF up to 500 KB, video 720p up to 10 MB.
4. Typography: texts contain non-breaking spaces and non-breaking hyphens.
   Preserve them when editing, or line breaks will break.

Section names in `site.md` are keys the code looks up; they must not be renamed.
Full rules, limits and common mistakes are in [AGENTS.md](AGENTS.md).

## Build and checks

A build is needed only when CSS/JS, the tab title or the site address changes:

```bash
python3 build_index.py
python3 scripts/check_site.py
```

`build_index.py` adds `?v=hash` versions to styles, scripts and fonts, rebuilds
Open Graph, `lastmod` in `sitemap.xml`, and the video manifest with sizes and
posters. CI additionally verifies that the build result is committed.

Adding a case, replacing images or editing texts needs **no build**.

## Publishing

GitHub Pages publishes branch `main` from the repository root. After a push the
site updates in 30–60 seconds. The `.nojekyll` file is mandatory: without it
Pages enables Jekyll and may drop some files.

## Materials and licence

The code can be read and used as an example. Texts, cases, images, video, fonts
and sounds belong to the author and are not intended for reuse without
permission. Third-party libraries keep their own licences: `marked` (MIT) and
Fancybox are in `assets/vendor/`.

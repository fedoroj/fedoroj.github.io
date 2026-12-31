# AGENTS.md — rules for the portfolio site

This file is for agents and for the owner. It explains how the site is built,
what may be changed automatically and what only by hand.

It is written in English on purpose: agents read it on every session, and
English costs fewer tokens than Russian. Site copy and `site.md` keys stay in
Russian; they are always quoted in code spans and must be used exactly as is.

## 1. What this project is

A static site with no bundler, frameworks or dependencies: plain HTML, CSS and
JS. Hosting — GitHub Pages, repository `fedoroj/fedoroj.github.io`, branch
`main`, published from the root. URL: **https://fedoroj.github.io/**

The key separation that must not be broken:

| Layer | Files | Who changes it |
| --- | --- | --- |
| Code | `css/*.css`, `js/*.js` | agent, only on an explicit task |
| Content | `site.md`, `cases/*/*.md`, `assets/**` | agent (cases) and owner (the rest) |

Content is **never** embedded in code. It is read at runtime from the paths
listed in `site.md`. That is why adding a case requires no JS/CSS changes.

## 2. Structure

```
index.html              page shell, loads css and js
404.html                fallback page for unknown addresses
site.md                 home content: texts, media paths, list of cases
cases/<slug>/
  <slug>-case.md        case article
  index.html            generated static page (search + link previews)
  og.jpg                generated 1200x630 preview image
  en/index.html         generated English page when the article has English
  assets/               case assets (relative paths in md)
cases/pages.json        manifest of generated pages (sitemap + OG input)
css/                    reset, variables, base, layout, main, case
js/
  content-state.js      loads site.md, skeletons, lazy media
  cases.js              parses content, cards, case dialog, media viewer
  main.js               menu, anchors, theme and language, about video, Fancybox,
                        custom context menu, outline-button glow
  theme.js              theme by local time (runs before paint)
  page-enter.js         page entrance
  hover-hue.js          green link hover hue animation (on by default)
  cursor-bubble.js      mouse-follower bubble labels for the custom cursors
  page-dots.js          background dot grid on canvas
  telegram-particles.js dust on the Telegram button
  action-sounds.js      three sounds for the hero buttons
  ui-sounds.js          preset set from the sound skill (do not edit)
assets/                 fonts, images, video, logos, preview, cursors, icons, vendor
  icons/mail-16.svg     source for the Hire icon (inlined in the menu CSS)
  icons/check-fill-20.svg  source for the inlined toast check
  icons/linkedin-20.svg  source for the LinkedIn menu icon
  images/avatar-feather-*.svg  three masks for the soft avatar edge
build_index.py          css/js/font versions + Open Graph from site.md
subset_fonts.py         rebuilds font subsets
scripts/build_cases.mjs static case pages from site.md + cases/*.md
scripts/build_og.py     OG images from case covers (needs Pillow)
scripts/check_site.py   pre-publish checks (run in CI)
.github/workflows/      check.yml (checks) + build-cases.yml (rebuilds pages)
```

## 3. site.md — a simple CMS

`site.md` is the only place where home texts and file paths are edited. It is
plain Markdown with tables. Every table row is a field.

- **Texts are a pair `Русский | English`.** An empty English cell means "use
  Russian".
- **Copy and typography are edited only in `site.md` and `cases/*.md`**, never
  in code.
- Texts contain **non-breaking spaces** (U+00A0) before long dashes and after
  short prepositions, a non-breaking hyphen in `QR‑код`, and en dashes in
  ranges. These are not random characters: keep them when editing, or line
  breaks will break.
- **On desktop (≥1025px) the outer page padding is 8px**: on the sides it
  becomes `8 + --side-controls-width (75px) + 8 = 91px`, the space for the
  fixed side menu on the left and the language/theme switches on the right.
  If you change the menu width, change `--side-controls-width` in
  `variables.css`. Below 1025px the header floats and the padding is 16px.
  The fixed controls follow the same 8px: `.fixed-nav` and
  `.fixed-preferences` use 8px padding, the logo sits 8px from the top, and
  the theme icon is centred on the logo. The only gap between the logo and
  the menu is the logo's own 12px `margin-bottom` (`.fixed-nav` has `gap: 0`);
  the theme icon and the language are 6px apart. On desktop the
  `.fixed-theme` / `.fixed-lang` wrappers are `display: contents`, so the
  buttons are direct column items and the container `gap` does all the
  spacing; mobile keeps the wrappers for the header grid order.
- **From 1280px** the page uses `--page-padding-wide` (100px, i.e. the same
  8 + 75 + 8 plus the former 9px) and the content width is capped by
  `--content-max-1280` (1024px), `--content-max-1440` (1200px) and
  `--content-max-1920` (1440px). The cap sits on `main`, so a `full` card
  equals that column, not the window width. Because the cap centres `main`,
  changing the gutter does not move the capped column; it only moves the
  fixed controls and the column below the cap.
- **Media paths** are local (`assets/images/...`) or full HTTPS URLs.
- Absolute paths (`/Users/...`) do not work after publishing.

### 3.2.1. Token names and palette

- **Do not wrap the stylesheets in `@layer`.** It was tried and reverted: a
  later layer beats selector specificity, so `section { padding }` from
  `main.css` started to win over `#works { padding-top }` from `layout.css`,
  and the "Работы" heading peeked into the hero. The files stay unlayered and
  rely on the load order reset → variables → base → layout → main → case.
- Token names are **role-based, not element-based**. Do not add names like
  `--fs-contacts` or `--works-gap`; use `--fs-display`, `--group-gap`,
  `--content-width-narrow`, `--logo-width-sm`, `--avatar-size` and so on.
  Recent renames: `--fs-contact(-min)` → `--fs-display(-min)`,
  `--fs-footer` → `--fs-meta`, `--fs-publication-title` → `--fs-card-title`,
  `--font-section-heading` → `--font-heading`, `--works-gap` → `--group-gap`,
  `--hero-avatar-*` → `--avatar-*`, `--archive-width` →
  `--content-width-narrow`, `--footer-mark-*` → `--logo-*`.
- **Palette rule**: a colour shade or alpha is only ever written as
  `--palette-<hue>-<step>` (optionally `-alpha-<percent>`) in `:root`, then
  used through semantic tokens. Unused palette steps are removed; add the
  needed step back when a new shade appears instead of hard-coding `hsl()` in
  a component.

Main sections: `Главный заголовок`, `Аватарка`, `Описание`, `Статус`,
`Кнопки`, `Работы` (+ `### Кейс: ...` blocks), `Архивное`, `Дизайн-артефакты`,
`Обо мне`, `Публикации`, `Контакты`, `Футер`, `Настройки вкладки`.

### 3.1. Avatar and poster

| Parameter | Value |
| --- | --- |
| `Превью` | `assets/video/avatar-serge-2025.mp4` |
| `Постер` | `assets/images/avatar-serge-2025-poster.jpg` |
| `Тип превью` | `auto` |

`Постер` is an optional static frame (the first frame of the preview). It is
shown instantly, and the video replaces it once loaded. Without a poster the
first screen waits for the clip.

- Poster formats: **only `.jpg` / `.jpeg` / `.png`**.
- The poster must be the **first frame** of the preview, otherwise the swap is
  visibly jarring. If the first frame has a background, use `.jpg`; if it is
  transparent, use `.png`.
- If the field is empty, no poster is used.

### 3.1.1. Soft avatar edge

The avatar is visually larger than its layout box: `.avatar` stays 200×200
(the hero column), while `.avatar__media` is 220×220 (10 px overhang per side).
The media is clipped by three SVG masks on the wrapper:
`avatar-feather-wide.svg` (170×170, `stdDeviation 16`),
`avatar-feather-tight.svg` (`stdDeviation 10`) and `avatar-feather-rim.svg`
(`stdDeviation 3`), intersected. The wrapper is the masked layer, so the hover
zoom scales only the video and the feathered edge stays still.

- Visible radius is `--avatar-radius: 32px`; mask `rx` is 29 at the 1.1 scale.
- The play control sits at `bottom: 24px` to clear the soft edge.
- `content-state.js` keeps `data-media-state` on `.avatar`, not on
  `.avatar__media`. Moving it back to the wrapper hides the play control.
- This is the default look; there are no `?avatar=` flags anymore.

### 3.2. Section names are keys, not decoration

`js/cases.js` finds blocks by the exact heading text. Rename `## Архивное` to
`## Архив` and the section simply disappears, with no error. Section order is
free, and so is table order inside a case: tables are found by their header
(`Параметр`, `Медиа`, `URL RU`). Headings and field names, however, must not be
changed.

Required `site.md` keys:

- `## Настройки вкладки` (tab settings), `## Курсоры` (cursor files),
  `## Подписи курсоров` (RU/EN bubble labels per cursor state), `## Навигация`
  (navigation)
- `## Главный заголовок` (hero; fields `Имя`, `Подзаголовок`), `## Аватарка`,
  `## Описание`, `## Статус`, `## Кнопки` (rows `Telegram` and `CV` are
  required), `## Окно кейса`
- `## Работы` and `### Кейс: <slug>` blocks. The `Описание` row is optional:
  remove it and the hint under the heading disappears together with its
  spacing (`#worksDescription` gets `hidden`). Commenting a table row is not
  valid Markdown — delete the row or leave its cells empty.
- `## Архивное` (not `## Архив`) and `### Архив: <slug>` blocks
- `## Дизайн-артефакты`
- `## Обо мне` plus `### Вступление RU` / `### Вступление EN`,
  `### Сводка`, `### Опыт работы`, `### Инструменты RU` / `### Инструменты EN`
- `## Публикации`, `## Контакты`, `## Футер`
- `## Уведомления` and `## Состояния контента` — toast, loading and error copy
- `## Контекстное меню` — labels for the custom right-click menu (RU/EN pairs)
- `## Инструкция` — the "how the site works" text at the bottom of the page

## 4. Adding or updating a case

Cases are the agent's zone. The owner manually edits only the avatar, the
about video, the CV, contacts and home copy.

### Step 1. Case folder

```
cases/<slug>/
  <slug>-case.md
  assets/cover.jpg
  assets/demo.mp4
  ...
```

`<slug>` is Latin letters, digits and hyphens, no spaces. Inside the `md` file
paths are **relative**: `assets/cover.jpg`, `assets/demo.mp4`.

### Step 2. Article

Plain Markdown. **The cover image comes first, then `# Title`** — a case opens
with a picture. After that come `##` sections.
Images — `![alt](assets/cover.jpg "Caption")` (the caption becomes
`figcaption`); video — `![](assets/demo.mp4)` (rendered as `<video controls>`,
no autoplay).

**The first media of the article must match the card's `Медиа` field in
`site.md`**: the dialog opens with the same frame or video as the card, and
**without a caption**. Link a shared file by a relative path from the case
folder, for example `![](../../assets/images/cases/case_21_9.jpg)`. If you
change the card media, update the first line of the article too.

Archive articles (`### Архив:` in `site.md`) are an exception: **media only**
with captions, a title and a one-line subtitle. No paragraphs of text: an
archive opens as a gallery. Language blocks `## Русский` / `## English` are
mandatory in archive files — the article is split by them.

### Step 3. Block in site.md

Added inside `## Работы`; block order equals card order:

```markdown
### Кейс: <slug>

| Поле | Русский | English |
| --- | --- | --- |
| Название | Название кейса | Case name |
| Год | 2025-2026 | 2025-2026 |
| Описание | Одна-две фразы о проекте и роли | One or two sentences |
| Теги | Финтех; B2B; App | Fintech; B2B; App |

| Параметр | Значение |
| --- | --- |
| Цвета тегов | lime; cyan; violet |
| Логотип | assets/logos/<slug>.svg |
| Ссылка логотипа | https://example.com |
| Стиль тегов | neutral |
| Медиа для мобильных | |
| Тип для мобильных | auto |
| URL RU | cases/<slug>/<slug>-case.md |
| URL EN | |

| Русский | English | URL RU | URL EN |
| --- | --- | --- | --- |
| Читать кейс | Read case | cases/<slug>/<slug>-case.md | |

| Медиа | Подпись RU | Подпись EN | Ширина | Медиа для мобильных | Тип для мобильных |
| --- | --- | --- | --- | --- | --- |
| cases/<slug>/assets/cover.jpg | Обложка | Cover | full | cases/<slug>/assets/cover-mobile.jpg |
| cases/<slug>/assets/process.jpg | Схема сценария | Flow map | 980 | | |
```

Table headers and field names in this example are literal `site.md` keys; do
not translate them.

`Медиа для мобильных` and `Тип для мобильных` are an optional phone version of
a frame (up to 767 px inclusive). This is how a separate crop is made, for
example 3:4 instead of 16:9. Empty means the main file is used. Only the
version matching the current window width is loaded.

Required tables: card fields, parameters, links (at least one row). The
"Галерея" table is optional. Empty cells are allowed.

A card is mini-storytelling: title, year, description, tags and links on top,
then images one after another, no bento grid. The first row of "Галерея" is the
card cover (the old `Медиа` field is supported only for blocks without a
gallery). Up to 6 images including the cover — `check_site.py` enforces this;
case articles have no limit.

Clicking an image or video opens the viewer; paging is limited to the frames of
one case. The article dialog is opened **only by links**: the title and rows of
the links table. A card caption is shown on one centred line, so keep it short;
the full text is visible in the viewer.

`Ширина` is `full`, `min` (440 px) or a pixel count; frames may differ, and an
empty cell inherits the cover width.

`Логотип` and `Ссылка логотипа` are a 48×48 app icon above the card title and
the address it links to (empty address — icon without a link). `Стиль тегов`:
empty — coloured chips, `neutral` — outlined with grey text.

Order inside a card: icon, title with year, description, links, tags, then
frames. On tablet/desktop (≥769 px) the 48×48 icon is **outside** the 440 px
text column: it is absolutely positioned to the left, 32 px from the column
(`right: calc(100% + var(--space-8))`), top-aligned with the title, so the
column still centres. At ≤768 px the icon stays above the title in the flow.
From the "Работы" heading to the cards and between cards — 108 px
(`--group-gap`); from text to the first frame — 48 px on desktop and 24 px on
phones. Frame caption — 12 px; with a caption the block reserves 24 px, and
a frame without a caption leaves a 16 px gap (the same 16 px applies to
uncaptioned media in a case article). Artifacts keep their 24 px block.

Paths in card tables are relative to the site root
(`cases/<slug>/assets/...`); in the article itself, relative to the article
folder (`assets/...`).

- `Цвета тегов`: `red, orange, yellow, lime, green, cyan, blue, violet, purple,
  pink, gray` — exactly the 11 colors from the Figma `tags` frame (node 24:15,
  `SZxEyjee6Sgywh1mLAlJRI`). Separate multiple values with `;`. Each named
  color maps to explicit `--tag-<name>-bg` / `--tag-<name>-fg` pairs for light
  and dark themes in `css/variables.css`; the neutral outline style is separate.
- `Тип`: `auto` (video by `.mp4`/`.webm`, everything else is an image), or an
  explicit `image`, `gif`, `video`. Needed for URLs without an extension.
- `Ширина`: `full`, `min` or a pixel count.
- `URL EN`: when empty, the English version shows the Russian file.

### Step 4. Check

- media sizes follow the limits in section 6;
- open the site locally (VS Code Live Server on `http://127.0.0.1:5500/`;
  `Запустить сайт.command` is the fallback);
- make sure the card and the article open and images are in place;
- rebuild the static case pages (see section 10) so search sees the new text.

No code changes are needed.

### 4.1. Case dialog and closing

On phones a case opens as a bottom sheet driven by WAAPI in `js/cases.js`
(there are no CSS keyframes for the mobile sheet): the panel slides up over
460 ms, follows the finger 1:1, closes on a downward flick (`> 0.5 px/ms`) or
after dragging `max(96px, 28% of sheet height)`, snaps back with
`cubic-bezier(0.32, 0.72, 0, 1)` (settle 420 ms, close 320 ms), rubber-bands
upward up to 44 px, and ties the backdrop opacity to `1 − y / height`. Touching
the sheet during enter, settle or close catches the current visual frame and
continues the gesture from there. A drag starting on the handle works at any
article scroll position; the article body still only drags from
`scrollTop === 0`. On phones the handle pill sits above the panel on the scrim
(not inside a strip): the case dialog is a transparent wrapper, the surface is
`.case-modal__body`, and the status handle is a sibling of `.status-modal__panel`
inside `.status-modal__shell` (gesture listeners live on the shell).

That is why **you must not call `dialog.close()` directly** — the dialog would
slam shut without animation. Every close path (the "Закрыть" button, a click
outside, Escape, swipe down) goes through `closeCaseDialog()`: on phones it
delegates to `closeCaseSheet()` (WAAPI), on tablets/desktops it keeps the
fade/scale `overlay-out`. The `close` event is asynchronous, so before calling
`dialog.close()` the backdrop is pinned to `opacity: 0`; otherwise removing the
closing class/animation could flash it back to full opacity for a frame.
`syncCaseSheet()` clears that inline opacity on the next open.
`prefers-reduced-motion` (or a browser without `dialog.animate`) closes
instantly; dragging still follows the finger through `--case-sheet-drag`. On
tablets and desktops there is no slide — only the dialog fade/scale.

iOS Safari (26 / Liquid Glass floating toolbar) fixes for the bottom sheets:
the sheet height is `90svh` (not `dvh`, so the sheet does not resize when the
toolbar collapses while the article scrolls); the compact status sheet uses an
absolutely bottom-anchored `.status-modal__shell` and both open animations
translate `100%` instead of a measured full height; on iOS touch devices the
page is locked with `html/body { overflow: hidden }` + a document `touchmove`
blocker instead of `body { position: fixed }` (fixed body reset the scroll and
made Safari's toolbar jump), while desktop still uses the fixed body; scrims
carry `box-shadow: 0 160px 0 0 <color>` to paint under the floating toolbar
where fixed layers are clipped; the full-width fixed `.case-modal` has an
opaque `--color-surface-case` background (rounded top) so Safari 26 tints the
toolbar area with the sheet colour instead of a jumping heuristic color; `html`
has an explicit background for the same reason. Do not replace these with
`dvh` heights or remove the scrim bleed without retesting on a real iPhone.

Article body text size is the `--article-font-size` token (`14px`); it also
applies to tables inside a case.

### 4.2. Status modal family (small and large)

Desktop modals are one family: **large** is the case dialog (`#caseDialog`),
**small** is the status window (`#statusDialog`, 400 px) opened from the hero
status row. Both use `dialog.show()` (not `showModal()`): no dim overlay, no
scroll lock, no inert background; the page scrollbar and wheel/touch scrolling
stay active. Both animate with the same `overlay-in` / `overlay-out` keyframes
(350 / 300 ms ease), use the same `.modal-close` X outside the top-right of
the panel, close on the X, a click outside the panel and Escape, and return
focus to the trigger. Only the width and content differ: the case is large and
loads its article; the status window is small (400 px) and reads its copy and
image from `site.md` → `## Окно статуса` (`Заголовок`, `Текст`, `Кнопка`,
`Ссылка`, `Картинка`, `Кнопка закрытия`). Its title matches `.work-title`
(Geist Mono 13 px, 600, primary), body text is 13/16 regular in
`--color-text-secondary`, CTA uses `btn btn--primary btn--neutral btn--fill
btn--l` (black in light, white in dark) and currently links to `#`; the image
is a 200×113 16:9 crop (`case_21_9.jpg` for now).

The whole `.hero-status` row (status indicator, text, info icon) is the trigger: under
`js/main.js` it gets `role="button"`, `tabindex="0"`, `aria-haspopup="dialog"`,
`aria-controls="statusDialog"` and `aria-expanded`; Enter/Space open it. The
info icon itself stays `aria-hidden`. On phones (≤767 px) the same dialog is a
compact bottom sheet limited by content height, with the case sheet's
`.case-modal__handle` (the white pill floats above the sheet on the scrim,
like polikarpov.site), scrim (opacity follows the finger), WAAPI physics
(open 460 ms, flick > 0.5 px/ms or drag max(96 px, 28 % of height), settle
420 ms, close 320 ms, rubber band 44 px, catch mid-animation), the same
`case-sheet-open` lock, `casesheetchange` header freeze and a Tab trap inside
the dialog.

## 5. marked.min.js — how it works

`assets/vendor/marked.min.js` is the vendored **marked v12.0.2** (MIT)
library, a Markdown parser for the browser. It is **not content**, it is a
library.

- Loaded by a plain `<script>` in `index.html`; it creates a **global
  `marked`**.
- `js/cases.js` uses `marked.lexer`, `marked.parse`, `marked.parseInline` and
  its own `marked.Renderer`.
- Script order matters: marked is loaded **before** `js/cases.js`.
- Do not rename, move, bundle or wrap it in a module: the file is already
  minified, merging gains nothing and the global `marked` would break.
- Updating the version means replacing the file; afterwards run
  `python3 build_index.py`.

### Sanitization

After parsing, HTML is filtered (`markdownFragment` in `js/cases.js`):

- allowed tags only: `P BR HR STRONG EM DEL A IMG H1-H6 UL OL LI BLOCKQUOTE
  PRE CODE TABLE THEAD TBODY TR TH TD FIGURE FIGCAPTION VIDEO SOURCE`;
- all attributes are stripped except those handled manually: `href`, `src`,
  `alt`, `title`, `poster`, `start`;
- `style`, `class`, `id`, `onclick` and other attributes, `<script>`,
  `<iframe>`, `<svg>` are removed; unknown tags are dropped with their content.

Hence the rule: in articles you **cannot** rely on inline styles, classes,
`<div>` layout or embedded widgets. Plain Markdown only.

## 6. Media: formats and limits

Allowed: **jpeg, png, gif, mp4, webm**. **WebP is not used** — an owner
decision; do not suggest or add it.

| Type | Limit | Comment |
| --- | --- | --- |
| JPG | width ≤ 1400 px, 150–250 KB | main format for photos and covers |
| PNG | only when transparency is needed | otherwise convert to JPG |
| GIF | ≤ 500 KB | short loops; GIF compresses poorly |
| MP4 | 720p, ≤ 10 MB, `+faststart` | main video format |
| WebM | ≤ 10 MB | alternative to MP4 |

- **Video autoplay depends on the audio track.** Without a track the clip plays
  by itself; with a track only after a user action. `build_index.py` prepares
  the list via `ffprobe` in `assets/video/audio-manifest.json`: `audio` and
  `duration` (the avatar button shows the duration without loading the file).
  Loudness is not evaluated; only the presence of a track matters. The same
  build extracts the first frame into `<name>-poster.jpg` next to the clip —
  a card placeholder until the video loads. After adding or replacing a video,
  run the build: otherwise the new file is treated as having sound, no poster
  exists, and `check_site.py` fails.
- **All media sizes live in the same manifest** (`width`, `height`). Thanks to
  them the loading skeleton matches the future image or clip immediately and
  the layout does not jump. Updated by the same build; if you replaced an
  image, run `build_index.py`.
  In the frame viewer a clip starts immediately on open but muted: the user
  enables sound with a player button. On paging, the clip is paused.
- File names: Latin letters, digits, hyphens. No spaces or Cyrillic.
- Replacing a file **under the same name** is a working way to update media.
  GitHub Pages cache is 10 minutes; the old version may be served that long.
- Avoid duplicating identical files across folders, but if a case must be
  self-contained, a duplicate is acceptable.
- Check heavy video and GIF after upload: `du -sh` and the size of the
  specific file.

## 7. Themes (light and dark)

The site has two themes: `body[data-theme="light"]` and `body[data-theme="dark"]`.
Switching is handled by `js/theme.js`, and the choice is remembered.

- Check any new media **in both themes**: transparent PNG/GIF must be readable
  on light and dark backgrounds.
- Do not bake a white or black background into transparent assets.
- UI screenshots and light mockups look like light rectangles in the dark
  theme; that is normal — do not add a frame or background.

## 8. Multilingual (RU / EN)

- The language lives in `<html lang>`; the switch changes texts on the fly.
- In `site.md` every text is a pair `Русский | English`. Empty EN = Russian.
- In `index.html` markup pairs are stored in `data-ru` / `data-en`.
- A case article is a separate `.md` per language, with paths in `URL RU` /
  `URL EN`. Empty `URL EN` means the English version opens the Russian file.
- When adding a case without an English translation, leave `URL EN` empty, but
  do **not** leave the English cells of `Название` and `Описание` empty —
  duplicating the Russian text is better than showing an empty card.

## 9. Performance: what is done and must not be broken

These decisions were made deliberately; do not roll them back:

- **Fonts are subset** to the characters used in the content (`pyftsubset`,
  all variable axes kept). If you add text with new characters (another
  script, rare symbols), run `python3 subset_fonts.py`, otherwise the
  characters fall back to a system font. Requires `pip3 install fonttools
  brotli`. Font originals live outside the repository; the path is passed as an
  argument.
- **Fonts have a version in the URL** (`?v=hash`), set by `build_index.py`
  both in CSS (`url("../assets/fonts/...")`) and in `<link rel="preload">`.
  This is critical: iOS Safari caches fonts by URL stubbornly and after a file
  replacement may keep serving the old (or broken) copy — text falls back to a
  system font and looks like "the font failed to load". Do not remove versions
  from CSS by hand: they are recalculated on every build.
- **The nav logo** is the text wordmark `<span class="nav-wordmark">` inside
  `.fixed-nav .logo`: `СФ` / `SF` via `data-ru`/`data-en`, set in Geist Mono
  13px regular, uppercase, with the same tracking as nav items. It inherits
  `currentColor`, so it follows the theme colour and the green hover/hue like
  a link. The old masked SVG span (`.nav-mark`) is kept in CSS for the
  static case-page logo (`case-page__mark nav-mark` is an `<img>`), not used
  in the home header anymore. On mobile/tablet (≤1024px) the logo grid column
  and button hug the word in all three header states (`grid-template-columns:
  auto max-content minmax(0, 1fr)`, logo width auto, menu `margin-left: 8px`,
  pinned header `padding-left: 11px`), so the visual 12px gaps from the edge
  and to «МЕНЮ» stay for both `СФ` and `SF` without a 32/40px wrapper.
- **The nav photo** (`<span class="nav-photo">` inside `.fixed-nav .logo`,
  `assets/icons/nav-photo.png` extracted from `favicon.ico`) sits to the left
  of the wordmark: 14×14px (`--logo-photo-size`), `border-radius: 4px`, 4px gap
  (`margin-right: var(--space-1)`). On mobile/tablet (≤1024px) it is always
  visible in every header state and at any scroll position. On desktop
  (≥1025px) it is collapsed (`margin-left: -18px`, opacity 0, shifted left) and
  slides in left-to-right when `hero.getBoundingClientRect().bottom <= 0`
  (`.is-photo-visible` toggled by `updateNavPhoto()` in `js/main.js`); scrolling
  back into the hero hides it again. Under `prefers-reduced-motion` the photo
  still appears/hides but without the transition.
- **The display font is named `"Lebowski by Pragmatica"`** in the `@font-face`
  rules and in `--font-heading`. Do not shorten it to `"Lebowski"`:
  Figma capture resolves the installed font by its full name.
- **`site.md` is cached** in production (`cache: 'default'`) and always fresh
  locally. Do not bring back `cache: 'no-store'` for production.
- **The footer logo** uses `loading="lazy"`; do not remove it — it weighs
  ~260 KB.
- **Theme switch icons are embedded in CSS as data URIs.** This is not a whim:
  the icons are drawn with `mask`, and if the mask file fails to load the
  browser paints nothing — on a dark background the button "disappears". The
  files `assets/icons/sun-20.svg` and `moon-20.svg` are the desktop source;
  `assets/icons/sun-18.svg` and `moon-18.svg` are embedded as data URIs in the
  `@media (max-width: 1024px)` override, where `.theme-switch .icon` is 18px
  (zero-state theme button is 28px so the language-to-theme gap stays 10px).
  If you change an icon, re-encode it into the matching `.icon--sun` /
  `.icon--moon` rule in `css/main.css`.
  The mobile menu uses `assets/icons/plus-13.svg` (13 px): closed it is a plus,
  when open it rotates 45deg into a cross with the same short transform
  transition (and reverses on close); `.menu-toggle .menu-toggle__plus` maps
  `--icon-url`. `chevron-down-13.svg` remains the source for the inline
  `.icon--down` chevron (used by `.disclosure-toggle`, which flips 180deg);
  `chevron-up-13`, `chevron-up-20` and `chevron-down-20` are not used.
- **Custom cursors** live in `site.md` → `## Курсоры` and become `--cursor-*`
  variables via `cases.js`; `variables.css` repeats the same defaults for the
  static case pages. The SVG files are **label-free** (one file per state, same
  for RU/EN): default = `cursor-default-violet.svg`, link =
  `cursor-pointer-blue.svg`, logo = `cursor-pointer-blue-1.svg` (green hand),
  email = `cursor-mail.svg`, avatar = `cursor-avatar-doge.svg`, close =
  `cursor-close-modal.svg`, text = `cursor-text.svg`, zoom =
  `cursor-zoom-in.svg`. Each SVG has a Retina twin `name@2x.png` (2× the SVG
  canvas, shadow baked into the pixels); `variables.css` and `cases.js` use
  `image-set(SVG 1x, PNG 2x)` with a plain `url(SVG)` fallback and
  `@supports (cursor: image-set(...))` (the design30club approach). SVG exports
  include drop-shadow render bounds, which shift the 24×24 frame inside the
  file; hotspots are in image coordinates (`cursorSettings` in `cases.js` and
  `variables.css`, export 16.12.2026): arrow/hand sit on the visible tip —
  default `5 3`, link/logo `6 4`; icon cursors keep the 24×24 frame origin:
  email/avatar `2 1`, close `1 0`, text `12 13` (centre of the I-beam), zoom
  `12 11` (lens centre). If the two tables drift, the icon no longer sits under
  the pointer and the bubble offset breaks; bump the shared `?v=` hash for the
  SVG+PNG pair in `site.md` and `variables.css` when replacing them. The
  desktop logo uses the logo pointer; every `a[data-fancybox]` uses
  `cursor-zoom-in`, while Fancybox keeps its native cursor. In the Fancybox
  viewer all custom cursors are disabled: `.fancybox__container` overrides
  `--cursor-*` with system keywords (`pointer`, `text`, `zoom-in`, `auto`) and
  `cursor-bubble.js` returns `null`/resets inside `.fancybox__container`
  (`MutationObserver` on body children), so the viewer uses Fancybox's own
  grab/zoom-in/pointer cursors. Do not hardcode cursor URLs in CSS or JS.
- **Cursor bubble** (`js/cursor-bubble.js`, `site.md` → `## Подписи курсоров`):
  a mouse-follower label with no inertia. The state is read from the hovered
  element's computed `cursor` URL (filename → CSS variable `--cursor-*`), so it
  follows the same rules as the CSS cursors. Labels: default purple «Вы/You»,
  link blue «Перейти/Go», logo green «Это я/That's me», email white
  «Копировать / почту» / «Copy email», avatar yellow «Ну да, не / 3D голова» /
  «Watch video». The theme switch and language buttons reuse the link colour
  and cursor but get their own labels: `theme` «Сменить тему/Change theme»,
  `lang` — the label in the *other* language: on RU «Switch to<br>English» (two lines), on EN
  «Переключить / на Русский» on two lines (in `site.md` the cells follow the
  same RU/EN columns), `top` for `#backToTop` «Наверх/To the top» (also reuses
  the link colour). States without a label (close, text, zoom) hide it. The
  `.fixed-theme` / `.fixed-lang` wrappers, their descendants, the
  `.lang-btn__label` spans and the `.fixed-preferences` container carry
  `cursor: var(--cursor-link)`; `.theme-switch .icon` has `pointer-events: auto`
  plus the same cursor, and the container needs `pointer-events: auto` on
  desktop where the wrappers are `display: contents`. At ≤1024px the container
  goes back to `pointer-events: none` (wrappers already catch their own hit
  areas) and coarse-pointer tap highlight is transparent on it and all
  descendants: otherwise a press/hold highlights the whole two-button group
  instead of one control. This keeps the blue hand
  over the icon, symbols and the gap/padding between theme and language, aligned
  with the hand's tip hotspot; `stateOf` picks the nearest of those two labels
  when the gap itself is hit. Geometry from the Figma file: bubble left = frame
  left + 20 px, top = frame bottom + 24 px (no gap under the 24×24 cursor
  frame); `place()` subtracts the cursor's tip-to-frame shift (`CURSOR_SHIFT`
  in `cursor-bubble.js`: 5,3 for default; 5.885,4 for link/logo/theme/lang/top)
  so the bubble stays tied to the frame, not to the hotspot. Near the
  right/bottom viewport edge it
  flips left/up with an 8 px margin and mirrors the corner radii
  (X: 16/2/12/16, Y: 12/16/16/2, both: 16/12/2/16) so the sharp 2 px corner
  always faces the cursor. Styles in `main.css`: Golos Text 13/16
  (line box 16 px), padding 6×8, radii 2/16/16/12, 1 px stroke **outside** the
  frame (Figma `strokeAlign: OUTSIDE`, drawn with an outer box-shadow spread),
  drop shadow `0 4 8` at 25% of the fill; text shadow only on purple/blue/
  green. Typing is like skopin.io: `clip-path` steps per character, 30 ms per
  character, 60 ms between lines, restarted only when the state or language
  changes; under reduced motion the text is shown at once. Position is updated
  directly in `pointerrawupdate` (transform only, no DOM reads, so it lands in
  the same frame) and `pointermove` (state changes) without rounding or
  easing; `data-flip` is only written when it changes. The bubble must follow
  the cursor with no inertia or lag. The layer is a manual `popover` so it is visible above
  the case dialog and Fancybox; it is `pointer-events: none`. Top-layer order
  is not `z-index`: any later popover/dialog paints above the bubble, so
  `raiseBubble` re-opens the popover after other layers open (a `toggle`
  listener for popovers and a `MutationObserver` on `open` for dialogs;
  `window.raiseCursorBubble` is exposed too). Static case pages
  embed their labels in `<script type="application/json"
  id="cursorLabelsData">` (written by `scripts/build_cases.mjs`), the home page
  receives them from `cases.js`. Hide it for touch pointers.
- **The toast check icon is embedded in CSS as a data URI** (source:
  `assets/icons/check-fill-20.svg`). On the first toast the mask must not be a
  separate request that arrives after the text. This is the same rule as the
  theme icons.
- **Toast** (`#siteToast`) is interactive: a click dismisses it and a pointer
  drag strictly along X or Y over 32 px swipes it away; diagonal movement locks
  to the dominant axis. The cursor stays the custom `--cursor-default`, not a
  grab hand. Its pointer events stop propagation so it does not close an open
  case dialog. Keep `pointer-events: auto`; do not lock it to `none`.
- **Loading skeletons follow design30club** (`js/content-state.js`,
  `css/main.css`): `--skeleton-base` is
  `color-mix(in srgb, var(--color-surface-page), var(--color-text-primary) 6%)`
  and `--skeleton-shimmer` is text-primary at 6.5% alpha; a full-width
  gradient layer (`::after` on `.skeleton-shape` / `.case-skeleton__shape`,
  `::before` on loading media and `.avatar__media`) sweeps from
  `translateX(100%)` to `translateX(-100%)` in `--skeleton-duration: 1.5s`
  linear infinite. `ContentState.panel()` renders layout-shaped placeholders
  for hero (name/subtitle/avatar lines/buttons), works cards, gallery and
  publication tiles, about blocks, contacts bars or a generic fallback, with
  the loading text visually hidden in `.content-state__status`; errors still
  render text + reload button. Shimmer is hidden under
  `prefers-reduced-motion`. Keep the shimmer layer separate from the base
  color and the 1.5s linear timing (that is what makes it read as design30club
  rather than the old ease-in-out background-position sweep); the works status
  text is hidden while `.content-skeleton` is present.
- **Page entrance** (`js/page-enter.js`) waits for the content and for the
  scroll position to settle before revealing the visible elements, so a reload
  in the middle of the page blurs/fades the current section rather than the
  hero that is about to scroll away. Do not remove the scroll-settle step.
  `.hero-image` is part of the list: the avatar appears together with the
  first screen, as it did before the static-case-pages work.
- **Scrollbar** (≥1025 px, `css/reset.css`): the page thumb is a metal/glass
  pill in the web 2.0 spirit — neutral grey body (same in both themes),
  cylindrical side shading, a glass highlight on top, a 1 px dark border and
  inner light/shade only (no outer shadow). Hover brightens the metal
  (neutral 70–80); the track stays transparent.
  Firefox gets a flat neutral `scrollbar-color`. The scrollbar inside the case
  modal/bottom sheet and the status window is hidden at every breakpoint
  (`scrollbar-width: none`, `::-webkit-scrollbar { display: none }`); scrolling
  still works.
- **Link hover hue** (`js/hover-hue.js`): while the pointer stays on a link
  (`a:not([data-fancybox])`), `--hover-hue` advances 0.12deg per frame and the
  green hover colour moves around the HSL wheel; on leave the counter resets to
  the green of `--palette-lime-40` (`hsl(100deg 100% 40%)`). The block
  `html.hover-hue` in `variables.css` derives `--color-accent-hover` and the
  article link hover from that hue with 100% saturation and 40% lightness,
  while the case-dialog scrollbar is hidden and the toast error stays red
  (`--palette-red-base`). Besides links, the nav logo, the theme
  switch and the language buttons start the loop (they share the green text
  hover); `.btn` links do not: they have their own hover. Under
  `prefers-reduced-motion` the class is not added at all, so the hover stays
  green. The same
  script animates the `::selection` background: while text is
  selected it starts at the lime of `--palette-green-lime`, derives H/S/L from
  that token and advances 0.12deg per frame, setting
  `--color-selection-background` inline on `<html>`; on clear it removes the
  override and the native lime returns. Selections inside inputs/textarea/
  contenteditable are skipped. The speed constants are at the top of the
  script.
- **The tools block expands smoothly** at every breakpoint: `setToolsExpanded`
  in `cases.js` animates the text height between the 3-line clamp and the full
  content over 250 ms, keeping `line-clamp` off while collapsing so the text is
  clipped rather than cut instantly. Under `prefers-reduced-motion` it switches
  with no animation.
- **Theme switch icons animate on toggle**: the outgoing icon rotates and
  scales down while fading (200 ms), the incoming one rotates in and scales up
  (320 ms, 60 ms delay), driven by the Web Animations API in `theme.js`. Both
  icons sit in one grid cell, so the button never changes size; under
  `prefers-reduced-motion` the swap is instant. Keep them stacked — switching
  to flex would shift the layout during the animation.
- **On phones the menu, language and theme controls are not selectable**
  (`user-select: none` under 768px): a long press must not select "МЕНЮ" or
  "EN"/"RU". Desktop keeps normal text selection.
- **Avatar** — poster plus swap to the animation after loading. The visual
  edge is the three-mask soft feather described in 3.1.1; the mask sits on the
  wrapper and the video alone scales on hover. The loading skeleton is painted
  on `.avatar__media`, not `.avatar`, so it is clipped by the same masks and
  never appears as a 200 px square. The image itself appears from opacity 0 +
  blur once (`is-revealed` is set on the first `ready` in `content-state.js`),
  so a poster → animation swap does not hide it again. The play control stays
  visible while loading; it must not be tied to `data-media-state`.
- **Card videos do not load before scroll.** While a card is far away a poster
  placeholder is shown; the clip is attached when the frame approaches the
  viewport.
- **The "video about me" (18 MB) does not load on page open.** The link sits in
  `data-src`; the file downloads on avatar click, and the duration comes from
  the manifest.
- **Case articles are prefetched** on hovering a case link (`prefetchCase`).
- **Images from Markdown** get `loading="lazy"` automatically.
- **Telegram button dust** (`js/telegram-particles.js`, canvas
  `.btn-particles`): 32 motes rise behind the button label at 1x speed, the
  particle maths is taken from joipro (github.com/mishanaer/joipro, MIT). The
  spawn inset is 6 px instead of joipro's 16: 16 is tuned for a 104 px banner
  and on a 48 px button leaves dust only in a narrow strip around the text. On
  desktop it runs only while the button is hovered or focused, on phones
  (`hover: none` / `pointer: coarse`) it runs by default while the button is on
  screen. The loop stops off-screen; `prefers-reduced-motion` disables the
  canvas entirely. Two buttons get it: the hero `#telegramCTA` and the compact
  `#headerContactCTA` in the floating header (appears after the hero is
  scrolled past). The compact one uses inset 4 and radius ×0.7 so the dust does
  not turn into noise on a 32 px-tall button. Layer order is
  explicit: the gradient and inset shadow live on `.btn--brand-telegram::before`
  (`z-index: 0`), the canvas sits above them (`z-index: 1`), text and icon
  above the canvas (`z-index: 2`); the button has `isolation: isolate`. Do not
  put the gradient or shadow back on the button itself — the shadow paints over
  the particles.
- **Background dot grid** (`js/page-dots.js`, canvas `.page-dots`): dots repel
  from the cursor and flash; a click sends a wave. While the cursor moves the
  grid is visible; when it stops for 0.45 s the dots fade out and stay
  invisible until the cursor moves again (like bencho.dev). On devices with a
  cursor it is enabled with `(hover: hover) and (pointer: fine)`; on touch
  screens the grid never stays visible and a tap only sends the wave. Disabled
  under `prefers-reduced-motion`; the loop stops once the grid has faded and
  everything settled. Grid step is
  20 px and dot radius 0.75 px — same as HeroDots on bencho.dev; in the light
  theme brightness is multiplied by 1.2, in the dark by 1 (that is why dots on
  white look smaller even though the geometry is identical — an optical
  illusion, not different sizes). Colour is taken from
  `--color-text-primary` via a probe element (`body` has a color transition,
  so right after a theme change the old value would be read). Over text and
  links the dots drop to 60% brightness; `.section-label` is in the target
  list because the Selected works heading is a `<div>`, not a heading. Do not
  add drift or timers.
- **Custom context menu** (`js/main.js`): desktop fine-pointer devices only.
  It replaces the native menu except in inputs, textareas and
  `contenteditable`. The menu lives in the top layer as a `popover`, so it is
  visible above case dialogs and Fancybox. Labels live in
  `site.md` → `## Контекстное меню`; the JS only keeps fallback copy. It always
  shows contact, hire and LinkedIn, then image/video/link/text actions, with
  icons only on those personal actions (Birman's rule: do not icon every row);
  LinkedIn has its own icon. Empty space
  adds Back/Forward/Reload after the same single divider; Back and Forward are
  disabled when the Navigation API or history says they are unavailable.
  The menu border repeats the outline-button glow, but weaker
  (`opacity 0.3`, `--menu-glow-size` 90px, cursor vars `--menu-glow-x/y`).
  The border and the glow live on the popover shell, while scrolling happens in
  `.context-menu__scroll`: `overflow` clips a border ring, and the UA popover
  style forces `overflow: auto`, so the shell sets `overflow: visible`.
  Hover is one shared indicator (`context-menu__indicator`) that slides between
  rows; do not put a background back on individual items. Row padding is
  `6px top / 7px bottom` in whole pixels: the icon and caps of Geist Mono sit
  above the line-box centre, so the extra bottom padding optically centres the
  row. Do not use fractional padding — Windows rounds it. Disabled items and
  all their children use the custom `--cursor-default`, not the link cursor.
  It blocks page scrolling with
  wheel/keyboard/touch events but keeps the scrollbar visible; do not lock it
  with `overflow: hidden`. A temporary download anchor must stop propagation,
  otherwise the global link handler adds a second click sound.
- **Outline button glow**: a `::before` on `.btn--outline` and
  `.btn.back-to-top` is masked to the 1 px border ring (`mask-composite:
  exclude`). A delegated `pointermove` updates `--btn-glow-x/y`; the glow is
  pure black in the light theme and pure white in the dark theme at opacity 1.
  The spot size comes from `--btn-glow-size`, set per button size (back-to-top
  and header controls are smaller than the hero CV). The border itself keeps
  its default colour on hover. The mask keeps the effect inside the button;
  do not remove it. Hidden where the control has no border (zero header state,
  desktop theme/language) and under reduce motion.
- **Status indicator and text wave**: the hero status starts with a 14×14
  «Soft Radar» (ported from OpenCode's `spinner-radar.ts`): a 5×5 grid of
  2×2 px dots on a 3 px pitch with the four corner dots hidden (21 dots), the
  centre dot steady, and a head sweeping clockwise around each ring with a
  fading trail (`dim = 0.2` at rest, 1 at the head; 1.8 s loop; fade curve
  multiplied by 0.85). The dots are neutral `currentColor` — no green, no
  glow. `js/main.js` builds the 25 grid cells (corners are hidden gaps) and
  drives opacity with `requestAnimationFrame` from the OpenCode formulas;
  under `prefers-reduced-motion` it paints one static frame. The status text
  (`#heroStatus`) carries the thinking-state shimmer from transitions.dev:
  a 20% highlight band sweeps over a 400% background in 2 s linear infinite
  (`background-clip: text`, two background layers, no duplicated text). Light
  theme: black base (`--palette-black-100`), grey highlight
  (`--palette-neutral-60`); dark theme: `--palette-neutral-90` base,
  `--palette-white-100` highlight; the wave stops under
  `prefers-reduced-motion` and the base colour stays readable. Next to the
  status text sits a 14 px info icon
  (`assets/icons/info-fill-14.svg`, `.icon--info.hero-status__info`): 4 px from
  the text, 12 px from the indicator to the text, `--color-status-info` at rest
  (neutral-70 in the light theme, neutral-60 in the dark theme), and
  `currentColor` when the whole `.hero-status` row is hovered on
  hover-capable devices.
- **Fancybox scrollbar**: the viewer hides the page scrollbar (its CSS sets
  `overflow: visible` on `html` plus `hide-scrollbar` on body). Do not force it
  back: a browser scrollbar paints above the viewer overlay. The stable
  `scrollbar-gutter` reserves the width, so nothing shifts.
- **Media have a thin outline** (`--media-hairline`: 5% black in the light
  theme, 8% white in the dark). In case cards, artifacts, publications, the
  "Обо мне" photo and archive covers the line is an `::after` layer above the
  frame (it stays put on zoom); in a case article it is an `outline` on the
  file itself. No outline: case logos, avatar and about video, footer GIF and
  Fancybox.
- **The "video about me" opens and closes with the same fade + scale at every
  width**, phones included: the dialog fades, only the player scales, closing
  waits for `animationend` before `dialog.close()`. Under
  `prefers-reduced-motion` there is no animation and the dialog closes at once.
- **The case dialog on tablet and desktop has a fixed height** (`100dvh − 64px`,
  `−128px` on tablet): loading, article and error do not change the dialog
  size. The skeleton follows the article order (media → title → text), and the
  "failed to load" state is vertically centred with symmetric padding.
- **Dialog opening animations have no `fill-mode`** (`animation: overlay-in …
  ease`, without `both`). An opacity animation on the `<dialog>` itself leaves
  it as a composited layer, and Chrome stops blurring the background under the
  close button and the "Don't forget to turn on the sound" hint. Closing
  animations keep `both`: there opacity 0 is needed until `dialog.close()`.

## 10. Build and publish

```bash
# only if css/js, Title or Site URL changed:
python3 build_index.py

# check locally:
# preview: VS Code Live Server on http://127.0.0.1:5500/
# fallback: double-click "Запустить сайт.command"

git add -A
git commit -m "what changed"
git push
```

GitHub Pages rebuilds the site in 30–60 seconds.

**When no code build is needed:** replacing images/video or editing texts in
`site.md` and `cases/*.md`. The static case pages are rebuilt automatically by
`.github/workflows/build-cases.yml` on every push that touches content: the
action runs the generator, the OG images, `build_index.py` and the checks, then
commits the result with `[skip ci]`. That bot commit can land after your push —
run `git pull --rebase` before the next edit. If the push only touched CSS/JS,
`check.yml` still wants `build_index.py` to have been run locally, so run the
chain below first. Locally the same chain is:

```bash
node scripts/build_cases.mjs
python3 scripts/build_og.py      # pip install pillow
python3 build_index.py
python3 scripts/check_site.py
```

### 10.1. Pre-push check

`python3 scripts/check_site.py` — broken links, media paths, one `h1`, valid
JSON-LD, absence of `text-rendering: optimizeLegibility` in CSS (it broke fonts
in Safari) and of WebP references. It also walks the generated `cases/*/index.html`
and `cases/*/en/index.html` (links relative to the page, exactly one `h1`,
`canonical`, `og:image`, description) and requires a page plus `og.jpg` for
every `### Кейс` / `### Архив` block. The same script plus a resource-version
check runs in CI on every push: `.github/workflows/check.yml`. If the check
fails, do not publish.

### 10.2. 404 page

`404.html` is a static page for unknown addresses. The number uses the same
typography as the large contacts (selector `.link--display,
.not-found__code` in `main.css`), so it changes together with contact tokens.
`build_index.py` injects the same css/js versions into it as into `index.html`
— remember it when renaming styles. It is `noindex, follow`: the page itself
does not enter search, but links from it are followed.

## 11. What not to do

- Do not edit `?v=` for css/js in `index.html` by hand — `build_index.py`
  does that.
- Do not rename or move `css/`, `js/`, `assets/`, `cases/`.
- Do not add bundlers, frameworks, npm dependencies or CDN scripts.
- Do not add WebP.
- Do not embed content in JS/HTML: texts live in `site.md` and `cases/`.
- Do not delete `.nojekyll` — otherwise Pages enables Jekyll.
- Do not commit `.DS_Store`, archives or video sources.
- Do not wrap the stylesheets in `@layer` and do not add a framework/build
  step: the site must stay plain CSS/JS (see 3.2.1 for the layer regression).
- Do not push unfinished prototype features or leave query flags behind on
  `main`; merge the approved behaviour without its flag or remove both (see
  section 19).

## 12. Division of work

| Task | Who |
| --- | --- |
| New case: folder, article, assets, block in `site.md` | agent |
| Replacing media inside a case | agent |
| Avatar, about video, photo, CV | owner by hand |
| Home copy, contacts, footer | owner by hand |
| Layout, style, script changes | agent on a separate task |

## 13. Theme and language: how they are resolved (do not "fix")

**Theme** (`js/theme.js`) comes from the **visitor's local time**, not from the
system setting:

- 07:00–20:59 — light, 21:00–06:59 — dark;
- a manual choice is stored in `sessionStorage` and lasts until the tab closes;
- recalculated on reload; on a live page the theme does not switch by itself.

The script sits at the start of `<body>` to avoid a flash. If you change the
logic, `resolveTheme(hour, savedTheme)` is the single decision point.

**Language** (`js/main.js`) — `localStorage` → first supported browser language
(`navigator.languages`) → Russian. Auto-detection is not saved, so the next
visit again respects browser settings. Switching updates `<html lang>`, the tab
title and meta descriptions.

Only one language button is visible: the language you can switch to. The active
button is hidden by `.fixed-lang .lang-btn.active { display: none; }`; clicking
the visible one toggles the language. Hover is the accent colour. This applies
at every width.

**Floating header** (≤1024 px) has three states:

- **zero**: static in the page flow, full-bleed at 0 offsets, no background,
  blur, border or radius. Theme and language are 32×32 squares without a
  border; the open menu expands in the flow without a separate surface.
- **pinned**: after 120 px of scrolling, a fixed glass bar (4 px top / 16 px side offsets)
  drops in. A spacer keeps the header height in the flow, so the page does not
  jump.
- **CTA**: once the hero has scrolled past, CV and Telegram are added to the
  right cluster. They fade and slide in from the right with a 45 ms stagger,
  and slide back out the same way when the hero returns (220 ms per button,
  `cubic-bezier(0.2, 0.7, 0.3, 1)`), always unless reduced motion is on.

In the pinned and CTA states the outline controls (language, theme, CV) have
no border and no hover glow; the right cluster sits flush with `gap: 0`
(language, theme, CV and the filled Telegram are four adjacent 40 px controls).
Gradient separators 1×32 px are overlaid on the button boundaries: one
between language and theme in the pinned state, plus a second between theme
and CV when the CTA state is visible. They use `--color-border-mobile-header`
(15% black in light, 15% white in dark) fading to transparent at both ends
(0% → 50% → 100%). On press (`:active`) these controls behave like the logo
and «МЕНЮ»: only the shared press-scale, with `border-radius: 0` and a
transparent background (Telegram keeps its filled pill). The zero state keeps
its borderless 32 px squares without separators and explicitly sets
`border-color: transparent`: otherwise entering `.is-pinned` animates
border-color from `currentColor` to transparent and flashes a white outline
in the dark theme.

The zero state does not animate and scrolls away with the page. If the open menu
is in the zero state and the expanded header is scrolled fully past the top
(`getBoundingClientRect().bottom <= 0`), `updateHeaderState()` closes the menu
and pins the header (so states 1/2 can appear). The removed menu height is
compensated in `window.scrollTo` and the collapse transition is bypassed for
one frame so the fixed bar appears at its normal 40px height without the
content jumping. Scrolling back
to the top fades the pinned glass bar out (`is-fading-out`) before it becomes
static again: the fade starts only when the bottom of the zero header reaches
the top of the viewport (`HEADER_FADE_AT` = the header's own height), not
100–150 px earlier. Reduced motion disables the drop-in, the CTA motion and
the fade.

**While the mobile case sheet is open** (`html.case-sheet-open`), the header is
frozen under the backdrop. `js/cases.js` dispatches `casesheetchange` when the
body is locked or released; `js/main.js` cancels the header fade/CTA timers and
ignores scroll-driven header and active-nav updates. Do not hide the navigation
for the modal: the backdrop and `inert` already cover it, and hiding it made the
glass bar fade out under the backdrop and drop back in (`header-drop`) after the
saved scroll position was restored. On release the scroll is restored before the
event refreshes state, so no header animation replays. The scrollbar lock sets
`window.scrollY` to 0 — that technical scroll must never drive header state.

**Prototype flags**: none currently. The mobile case-sheet physics described in
4.1 is the default behaviour, not a flag. How test features, flags and pushes to
`main` are handled is documented in section 19.

**Hero subtitle** uses the display face of the name (Lebowski, 20 px, bold,
uppercase) as the default. It is one line sized by its text, so it overflows
the 200 px hero column symmetrically; `margin-inline: 0` is required because
the `auto` margins of `.section-hint` win over `align-items: center` and pin an
over-wide line to the left edge.

**Main navigation**: all items use the primary colour at every breakpoint, so
there is no black/grey active highlight during scroll (the mobile menu keeps
every item black/white in both themes). At ≥768 px the active item gets a
trailing `←` via `::after` on `.link--nav.active` (no extra node), e.g.
`Работы ←`; below 768 px the arrow is off and `.active` changes nothing
visually.

## 14. SEO and ATS: what is in index.html

- `<title>`, meta description, `canonical`, `robots`, `theme-color` are static
  in the markup because crawlers read it before scripts run.
- `js/main.js` (`metaDescriptions`) keeps `description`, `og:description`,
  `twitter:description`, `og:locale` in sync with the interface language.
  When editing a description, change **both** the static `<meta>` and this
  object.
- JSON-LD (`Person` + `WebSite`) — structured data for Google/Yandex. Update
  `sameAs` and `knowsAbout` when links or specialization change.
- `<noscript>` — a static version: name, role, list of cases, contacts. The
  main content is loaded from `site.md`, so without JS the page would otherwise
  be empty.
- `robots.txt` + `sitemap.xml` in the root. `site.md` and `cases/*.md` **must
  not** be disallowed in robots: search engines must read them to render the
  content.
- `lastmod` in `sitemap.xml` is **not edited by hand**: `build_index.py`
  rewrites the file from `cases/pages.json` (written by
  `scripts/build_cases.mjs`), using the last commit date of each Markdown file.
  The home page uses the date of `site.md`/`cases/`.
- **Case pages**: every case and archive block in `site.md` gets a static page
  `/cases/<slug>/` with the full article, `canonical`, Open Graph, an
  `Article` JSON-LD and a 1200×630 `og.jpg` cropped from the cover. When the
  article has an `## English` section or a non-empty `URL EN`, an English page
  is written to `/cases/<slug>/en/` with `hreflang` alternates. The home page
  keeps the dialog; the static pages exist for search and link previews.
  Their asset links are depth-relative (`../../` or `../../../`), so a new
  page depth needs its own prefix — the generator computes it from the folder.
- **One `h1` per page**: the name in the hero (`#heroName`); on a generated
  case page the article title. The description is a `<p>`, not a heading. The
  `h1` inside `<noscript>` is visible only without JS.
- The comment at the top of `index.html` is an instruction for ATS and AI
  agents. Keep it consistent with the facts: if the role, city, stack or job
  status change, update both the comment and the JSON-LD.
- When the domain changes, update: `canonical`, `og:url` (generated from
  `Site URL` in `site.md`), JSON-LD `url`/`@id`, `sitemap.xml`, `robots.txt`.

## 15. UI sounds (js/ui-sounds.js)

Sounds are a ready set of procedural presets from the **sound** skill
(https://github.com/mishanaer/sound), with no audio files and no dependencies.

**`js/ui-sounds.js` is copied from the skill unchanged.** Do not translate
comments, wrap, refactor, add settings, volume, a mute button, new presets or
preloading. To update, replace the file entirely and refresh the hash in
`main.js` (see below).

Presets: `press`, `click`, `tap`, `hover`, `select`, `toggle`, `tick`.
One sound per interaction.

Where it is wired:

- `main.js` — the delegated link handler: regular links and `mailto:` play
  `click`, CTAs and `[data-fancybox]` (images, artifacts) play `tap`. Case
  cards `[data-open-case]` are skipped here: they have their own sound.
- `cases.js` — buttons, switches, case cards, dialog close. Handlers set
  `event.uiSoundHandled = true`, so a nested element does not duplicate the
  parent's sound.
- Empty space, text and background are **not** sonified. There must be no
  global "tap on any click".
- The context menu plays `tap` on opening and `click` on an item. Its
  temporary download anchor stops propagation and sets `uiSoundHandled`, so a
  Save action does not play a second click.
- **The three hero buttons have their own sounds** (`js/action-sounds.js`):
  Telegram — `landed`, CV — `till`, presentation — `perk`. These are short
  synthesized presets from the Cabra Sound library (bencho.dev/sounds), with no
  audio files; the shared link handler in `main.js` gives them their sound and
  returns, so there is no double click. The list is closed: everything else
  uses presets from `ui-sounds.js`.

`prefers-reduced-motion` (reduce motion) is honoured by the module itself: when
the system setting is on, sound is disabled. This is a skill requirement — do
not bypass it.

**The version hash in `js/main.js`** (`import('./ui-sounds.js?v=...')`) is
updated by hand: `build_index.py` versions only `href`/`src` in `index.html`.
After replacing the file: `shasum -a 256 js/ui-sounds.js | cut -c1-12`.

If there is silence on an iPhone, first check the "Silent" switch on the body
and `prefers-reduced-motion` (reduce motion) in settings: iOS mutes Web Audio
for both.

## 16. How content becomes a page

Order matters: if you reorder the scripts, some content will not appear.

1. `index.html` — the shell. It holds only the frame markup, `<noscript>` for
   search engines and AI agents, and links to files with `?v=` versions. Home
   copy is not here.
2. `js/content-state.js` — loaded in `<head>`, before styles. It immediately
   draws skeletons, reads `site.md` (`no-store` locally, `default` in
   production), retries once on failure and times out after 10 s. The same
   promise is shared by the home page and the case dialog.
3. `js/cases.js` — `marked.lexer` → sections → `compile()`. Checks live there
   too: navigation anchors exist, `Telegram` and `CV` buttons exist, a card has
   its first image. Then rendering: hero, texts (`data-ru` / `data-en` pairs),
   case cards, archive, artifacts, "Обо мне", publications, contacts, footer.
4. **Case card.** Top — logo, title with year, description, links, tags.
   Bottom — frames from the "Галерея" table (up to 6 including the cover).
   Clicking the title or a link row opens the case dialog. Clicking a frame
   opens the Fancybox viewer, limited to that case's frames.
5. **Case dialog** — `<dialog id="caseDialog">`. The article is loaded from
   `URL RU` / `URL EN` in `site.md`, parsed by `marked.parse` and sanitized
   against a tag/attribute whitelist. While loading — a skeleton in the article
   order; on error — the same fixed-height dialog with a "Обновить" button.
   Closing always goes through `closeCaseDialog()`, otherwise there is no
   animation.
6. **Media.** `assets/video/audio-manifest.json` stores sound presence,
   duration and frame sizes. Cards use it for poster placeholders, the skeleton
   matches proportions, and a silent clip plays by itself. The manifest is
   rebuilt by `build_index.py`.
7. `js/main.js` — menu, smooth anchors, language, theme, "video about me" on
   click, Fancybox bindings, shared sounds, the custom context menu and the
   outline-button glow. `js/theme.js` sits at the start of `<body>` to avoid a
   flash. `js/page-dots.js` — the background grid,
   `js/action-sounds.js` — three hero button sounds,
   `js/hover-hue.js` — the link hover hue,
   `js/cursor-bubble.js` — the cursor bubble labels.
8. `build_index.py` — CSS/JS/font versions, Open Graph, `lastmod` in the
   sitemap, video manifest and posters. `scripts/check_site.py` — the checks CI
   repeats.

## 17. If you reuse this site

The site is designed as "content apart, code apart". You can reuse it without
touching JS if you keep the `site.md` structure and folder layout.

### 17.1. Steps

1. Copy the whole repository, not just `index.html`: without `js/`, `css/`,
   `cases/` and `assets/` the page is empty.
2. Change the address: `Site URL` in `site.md`, then `canonical` and `og:url`
   in `index.html`, `url` / `@id` in JSON-LD, `robots.txt`, `sitemap.xml`.
   Then run `python3 build_index.py`.
3. Replace content in `site.md`, keeping section names (see 3.2). Start with
   `Настройки вкладки`, `Навигация`, `Главный заголовок`, `Кнопки`.
4. Add cases as described in section 4: folder `cases/<slug>/`, article,
   assets, block `### Кейс: <slug>`. The first line of the article is the same
   media as the cover.
5. Check media against the limits in section 6. Do not use WebP. File names —
   Latin letters, digits, hyphens.
6. Fonts: add your `.woff2` files, declare them in `css/base.css` or
   `variables.css`, then run `python3 subset_fonts.py` (requires `fonttools`
   and `brotli`) and `build_index.py`. Check Cyrillic, Latin and the punctuation
   used in the texts. Font licences are a separate matter.
7. Avatar and "video about me": poster = first frame, video in `data-src`;
   duration and sound come from the manifest after the build.
8. Publish: GitHub → Settings → Pages → Deploy from a branch, branch `main`,
   folder `/ (root)`. The `.nojekyll` file is mandatory, otherwise Pages
   enables Jekyll and may drop files.
9. Enable both workflows: `.github/workflows/check.yml` catches broken links,
   uncommitted build results and forbidden things like WebP, and
   `.github/workflows/build-cases.yml` rebuilds `cases/<slug>/` pages, OG
   images and the sitemap on content pushes.

### 17.2. Where to change what

| What you need | Where |
| --- | --- |
| Colours, spacing, radii, typography | `css/variables.css` |
| Page grid and breakpoints | `css/layout.css` |
| Components: cards, dialogs, buttons | `css/main.css` |
| Home copy and media paths | `site.md` |
| Case articles | `cases/<slug>/<slug>-case.md` |
| Card, dialog and viewer logic | `js/cases.js` |
| Menu, language, theme, about video | `js/main.js`, `js/theme.js` |
| Context menu, outline glow, header states | `js/main.js`, `css/main.css`, `css/layout.css` |
| Context menu labels | `site.md` → `## Контекстное меню` |
| Cursor files and bubble labels | `site.md` → `## Курсоры`, `## Подписи курсоров` |
| Cursor bubble logic and styles | `js/cursor-bubble.js`, `css/main.css`, `css/variables.css` |
| Soft avatar edge | `assets/images/avatar-feather-*.svg`, `css/main.css` |
| Background dot grid | `js/page-dots.js` |
| Resource versions, OG, sitemap, manifest | `build_index.py` |
| Static case pages and sitemap | `scripts/build_cases.mjs`, `build_index.py` |
| Case OG images | `scripts/build_og.py` (crop of the card cover) |
| Link hover hue | `js/hover-hue.js`, `html.hover-hue` in `css/variables.css` |
| Auto-build on push | `.github/workflows/build-cases.yml` |
| Pre-publish checks | `scripts/check_site.py` |

### 17.3. Pre-publish checklist

- 1440, 1280, 1024, 768 and 390 px: cards, case dialog, menu.
- Light and dark themes: media outlines, dots, text on overlays.
- RU and EN: empty English must not produce an empty card.
- Phone: the case dialog slides in and out, swipe down closes it, video does
  not load before scroll.
- `prefers-reduced-motion`: no animations and no sound.
- Without JS: `<noscript>` shows the name, cases and contacts.
- `python3 scripts/check_site.py` and `python3 build_index.py` — no diff
  (except `sitemap.xml`, which CI forgives).
- A case page opens at `/cases/<slug>/`, shows the OG image in a preview and
  has exactly one `h1`; a link hover moves through hues and fades back to
  green `hsl(100 100% 40%)`; the scrollbar hover stays green.

## 18. Traps we have already hit

| Symptom | Cause | What to do |
| --- | --- | --- |
| Blur under the close button and hint disappeared | `fill-mode: both` on the `<dialog>` animation | opening without `both`, closing may keep it |
| "Don't forget to turn on the sound" hint overlaps the video | `scale` on the dialog itself: `position: fixed` children resolve against it | scale only the player, dialog uses `fade` |
| Case dialog jumps in height | height driven by content | fixed height, error centred |
| "The font failed to load" on iOS | Safari caches a font by URL | `?v=hash` in CSS and preload, do not remove |
| Old version still visible after deploy | GitHub Pages cache ~10 minutes | wait or rename the file |
| Line breaks in texts broke | non-breaking spaces lost | keep NBSP and `U+2011` |
| `#works` stays in the address | default anchor navigation | `cleanHash` in `main.js` |
| Focus outline visible after a tap | programmatic focus in Safari | `is-pointer-open` class |
| Video with sound does not autoplay | autoplay policy | expected: the user enables sound |
| Double sound on one click | nested handlers | `event.uiSoundHandled = true` |
| Toast icon appears after the text | mask SVG fetched on the first toast | inline it as a data URI |
| Double sound on Save image/video | the synthetic download anchor bubbles to the link sound handler | stop propagation on the anchor and mark it handled |
| Context menu item stays highlighted after leaving | the item keeps focus | move focus back to the menu container on `pointerleave` |
| Page scrollbar disappears when a menu opens | locking with `overflow: hidden` | block wheel/keyboard/touch instead; keep the scrollbar |
| Outline glow spills outside the button | unmasked pseudo-element | keep the 1 px `mask-composite: exclude` ring |
| Menu border glow is missing | scroll `overflow` clips the ring (the popover UA style adds it) | shell `overflow: visible`, scroll in `.context-menu__scroll` |
| Works heading peeks into the hero | `@layer` made `section { padding }` beat `#works { padding-top }` | stylesheets stay unlayered; see 3.2.1 |
| Link hover hue does not move | the old `?hover=hue` flag or a `.btn` link | links only; the flag is gone; start hue 100 |
| Cursor bubble hides under the context menu / dialog | both are in top layer; later shown wins, `z-index` is ignored | `raiseBubble` re-opens the bubble after `toggle` / dialog `open` |
| Cursor bubble sits under the case dialog | fixed layer outside the top layer | keep the bubble a manual `popover` with `pointer-events: none` |
| Cursor bubble offset from the icon | SVG export render bounds shift the 24×24 frame; arrow/hand hotspot must be the visible tip | hotspots (`cursorSettings`): default 5 3, link/logo 6 4, email/avatar 2 1, close 1 0, text 12 13, zoom 12 11; bubble subtracts `CURSOR_SHIFT` so it stays frame+20/+24 |
| Blue pointer slips to system on theme/language | 6px gap/padding hit body; tiny controls meant aiming at the visible hand while hotspot was frame origin | `.fixed-preferences` pointer-events/cursor, icon pointer-events, `.lang-btn__label`, and tip hotspots (6 4) |
| Mobile press highlight spans both theme and language | `.fixed-preferences { pointer-events: auto }` made the 2-button-wide wrapper a tap target and inherited default tap highlight | at ≤1024px container `pointer-events: none`; transparent `-webkit-tap-highlight-color` on the preferences subtree |
| Cursor blurry/without shadow on Retina | SVG cursor filter/1x asset | ship `name@2x.png` with baked shadow and `image-set(SVG 1x, PNG 2x)` + `@supports` fallback |
| Pointer cursor slips between theme and language | desktop wrappers are `display: contents`; 6px gap/padding hit the container/body | `.fixed-preferences { pointer-events: auto; cursor: var(--cursor-link) }` and pick nearest bubble label |
| Unknown `@2x.png` entries in audio-manifest | build_index scanned `assets/cursors/*.png` as content media | excluded cursor PNGs from the manifest scan |
| Selected works heading has no text cursor and dots do not dim | it is a `.section-label` div, not an `h2` | keep `.section-label` in the text-target lists |
| Dialog closes without animation | direct `dialog.close()` | only `closeCaseDialog()` |
| `backdrop-filter` does not work in Safari | missing prefix | duplicate `-webkit-backdrop-filter` |
| Height jumps on phones | `100vh` ignoring browser bars | `100dvh` and `safe-area` |
| Hover effect sticks on touch | `:hover` without a media query | `@media (hover: hover)` |
| Markdown styles do not work | the sanitizer strips `class` and `style` | plain Markdown only |
| Local page is empty after double-clicking `index.html` | `fetch` does not work over `file://` | serve it (Live Server on port 5500 or `Запустить сайт.command`) |
| An edit landed in a look-alike folder | two directories with different Unicode dashes | check `pwd` and `git status` |
| CI fails after a CSS/JS edit | `build_index.py` was not run | run the build and commit |
| `git push` rejected | the owner pushed meanwhile | `git pull --rebase origin main`, then push |

## 19. Prototype features, flags and pushes to main

- When the owner asks for an experimental feature, build it behind a separate
  query flag (for example `?name=value`): JS adds a class to `<html>` and the
  default behaviour stays untouched. Keep all flag handling in that one place.
- The flag is temporary and **never lives on `main`**. Develop and review it
  locally (Live Server) or on a separate non-`main` branch; do not push flag
  prototypes to `main`, because `main` is the published site.
- If the owner approves the feature: make it the default behaviour, remove the
  query flag and its dead branches/classes, update `AGENTS.md` and the docs,
  rebuild (`node scripts/build_cases.mjs`, `python3 build_index.py`,
  `python3 scripts/check_site.py`) and push the clean result to `main`.
- If the owner rejects it: delete the feature and the flag completely — no
  dangling CSS, JS, tokens, copy or docs — rebuild, check and push the cleanup.
- Do not leave a disabled flag or half-removed prototype on `main` "just in
  case". Git history keeps old implementations; the current tree has no
  experimental flags once the decision is made.

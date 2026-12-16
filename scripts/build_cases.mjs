#!/usr/bin/env node
/* Статические страницы кейсов для поиска и превью ссылок.
 *
 * Берёт блоки «### Кейс: <slug>» и «### Архив: <slug>» из site.md, читает
 * Markdown статьи, превращает его в HTML тем же marked, что и в браузере,
 * и пишет cases/<slug>/index.html. Для английской версии — cases/<slug>/en/.
 *
 * Запуск: node scripts/build_cases.mjs
 * Список созданных страниц пишется в cases/pages.json для sitemap.xml.
 */
import { createRequire } from 'node:module';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { marked } = require('../assets/vendor/marked.min.js');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => readFile(path.join(ROOT, file), 'utf8');
const hash = file => createHash('sha256').update(require('node:fs').readFileSync(path.join(ROOT, file))).digest('hex').slice(0, 12);

const VIDEO = /\.(mp4|webm)$/i;

/* ---------- site.md ---------- */

const sections = markdown => {
  const result = new Map();
  let key = '';
  for (const token of marked.lexer(markdown, { gfm: true })) {
    if (token.type === 'heading' && token.depth === 2) {
      key = token.text.trim();
      result.set(key, []);
    } else if (key) result.get(key).push(token);
  }
  return result;
};

const rawTables = tokens => tokens.filter(token => token.type === 'table').map(token => ({
  header: (token.header || []).map(cell => cell.text.trim()),
  rows: token.rows.map(row => token.header.map((_, index) => (row[index]?.text || '').trim())),
}));

const tableWith = (tokens, name) => rawTables(tokens).find(entry => entry.header.includes(name));

// «| Поле | Русский | English |» → { Поле: { ru, en } }
const fieldsTable = tokens => {
  const result = {};
  for (const row of tableWith(tokens, 'Поле')?.rows || []) {
    result[row[0]] = { ru: row[1] || '', en: row[2] || '' };
  }
  return result;
};

// «| Параметр | Значение |» → { URL RU: ... }
const paramsTable = tokens => {
  const result = {};
  for (const row of tableWith(tokens, 'Параметр')?.rows || []) {
    result[row[0]] = row[1] || '';
  }
  return result;
};

const casesFromSite = markdown => {
  const found = [];
  for (const [section, tokens] of sections(markdown)) {
    if (!['Работы', 'Архивное'].includes(section)) continue;
    let current = null;
    for (const token of tokens) {
      if (token.type === 'heading' && token.depth === 3) {
        const match = /^(?:Кейс|Архив):\s*(\S+)\s*$/.exec(token.text.trim());
        if (match) { current = { slug: match[1], archive: section === 'Архивное', tokens: [] }; found.push(current); }
        else current = null;
      } else if (current) current.tokens.push(token);
    }
  }
  return found.filter(item => item.slug);
};

/* ---------- разбор блока ---------- */

const caseData = item => {
  const fields = fieldsTable(item.tokens);
  const params = paramsTable(item.tokens);
  const gallery = tableWith(item.tokens, 'Медиа');
  const cover = (gallery?.rows[0]?.[0]) || params['Медиа'] || params['Обложка'] || '';
  return {
    slug: item.slug,
    archive: item.archive,
    name: { ru: fields['Название']?.ru || item.slug, en: fields['Название']?.en || fields['Название']?.ru || item.slug },
    year: fields['Год']?.ru || '',
    description: { ru: fields['Описание']?.ru || '', en: fields['Описание']?.en || fields['Описание']?.ru || '' },
    role: { ru: fields['Роль']?.ru || '', en: fields['Роль']?.en || fields['Роль']?.ru || '' },
    urlRu: params['URL RU'] || '',
    urlEn: params['URL EN'] || '',
    cover,
  };
};

/* ---------- Markdown → HTML ---------- */

const escapeHtml = value => String(value)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const trimExt = url => url.split('#')[0].split('?')[0];

// Строчный Markdown (подписи футера): ссылки открываются в новой вкладке.
const inlineHtml = text => marked.parseInline(text || '')
  .replace(/<a href="(https?:[^"]+)"/g, '<a href="$1" target="_blank" rel="noopener noreferrer"');

const isExternal = url => /^(https?:|mailto:|tel:|data:|#|\/)/i.test(url);

const articleSection = (markdown, lang) => {
  const parts = {};
  let current = null;
  for (const token of marked.lexer(markdown)) {
    if (token.type === 'heading' && token.depth === 2 && ['Русский', 'English'].includes(token.text)) {
      current = token.text === 'Русский' ? 'ru' : 'en';
      parts[current] = '';
    } else if (current) parts[current] += token.raw;
  }
  if (!parts.ru && !parts.en) return markdown;
  return parts[lang] || parts.ru || parts.en || markdown;
};

function renderMarkdown(markdown, sourcePath, lang, mdToPage) {
  const baseDir = path.posix.dirname(sourcePath);
  const figures = [];
  const resolve = raw => {
    if (!raw) return raw;
    if (isExternal(raw)) return raw;
    const clean = trimExt(raw);
    const page = mdToPage.get(path.posix.normalize(path.posix.join(baseDir, clean)));
    if (page && /\.md$/i.test(clean)) return page;
    const suffix = raw.slice(clean.length);
    return '/' + path.posix.normalize(path.posix.join(baseDir, clean)) + suffix;
  };
  const original = new marked.Renderer();

  const renderer = new marked.Renderer();
  renderer.html = token => /^<br\s*\/?>\s*$/i.test(String(token).trim()) ? '<br>' : String(token);
  renderer.link = (href, title, text) => {
    const target = resolve(href);
    const external = /^https?:/i.test(target) && !target.startsWith('/');
    const attrs = external ? ' target="_blank" rel="noopener noreferrer"' : '';
    const label = title ? ` title="${escapeHtml(title)}"` : '';
    return `<a class="link link--article" href="${escapeHtml(target)}"${label}${attrs}>${text}</a>`;
  };
  renderer.image = (href, title, text) => {
    const source = resolve(href);
    const caption = title ? `<figcaption>${escapeHtml(title)}</figcaption>` : '';
    const media = VIDEO.test(trimExt(source))
      ? `<video src="${escapeHtml(source)}" controls playsinline preload="metadata"${text ? ` aria-label="${escapeHtml(text)}"` : ''}></video>`
      : `<a class="case-image-link" href="${escapeHtml(source)}"><img src="${escapeHtml(source)}" alt="${escapeHtml(text || '')}" loading="lazy" decoding="async"></a>`;
    const id = figures.push(`<figure class="article-media">${media}${caption}</figure>`) - 1;
    return `\u0000FIG${id}\u0000`;
  };
  renderer.table = (header, body) => `<div class="article-table">${original.table(header, body)}</div>`;

  let html = marked.parse(articleSection(markdown, lang), { renderer, gfm: true });
  html = html.replace(/<p>\s*\u0000FIG(\d+)\u0000\s*<\/p>/g, (_, index) => figures[index]);
  html = html.replace(/\u0000FIG(\d+)\u0000/g, (_, index) => figures[index]);
  // Сырой HTML из статьи: <video src>, <source src>, <video poster>.
  html = html.replace(/\b(src|poster)="([^"]*)"/g, (match, attribute, value) => {
    const target = resolve(value);
    return target === value ? match : `${attribute}="${escapeHtml(target)}"`;
  });
  // Одиночное медиа в абзаце — самостоятельный кадр, как в модальном окне.
  html = html.replace(/<p>\s*(<video[\s\S]*?<\/video>)\s*<\/p>/g,
    (_, video) => `<figure class="article-media">${video}</figure>`);
  html = html.replace(/<p>\s*((?:<a[^>]*>)?<img[^>]*>(?:<\/a>)?)\s*<\/p>/g,
    (_, image) => `<figure class="article-media">${image}</figure>`);
  return html;
}

/* ---------- страница ---------- */

const cssFiles = ['reset.css', 'variables.css', 'base.css', 'main.css', 'case.css'];

// Подписи курсоров для статической страницы: берём язык этой страницы,
// скрипт пузыря печатает их и на RU-, и на EN-странице.
const cursorLabelsJson = page => {
  const labels = {};
  for (const [state, value] of Object.entries(page.cursorLabels || {})) {
    const text = value[page.lang] || value.ru || '';
    if (text) labels[state] = { ru: text, en: text };
  }
  return JSON.stringify(labels).replace(/</g, '\\u003c');
};

const pageHtml = (data, page) => {
  const { lang, article, canonical, alternates, ogImage, siteUrl } = page;
  // Глубина папки: cases/<slug>/ — 2, cases/<slug>/en/ — 3.
  const root = '../'.repeat(page.dir.split('/').length);
  const name = data.name[lang];
  const hero = page.hero[lang];
  const role = page.role[lang];
  const description = data.description[lang] || data.role[lang] || name;
  const title = `${name} — ${hero}`;
  const styles = cssFiles.map(file => `    <link rel="stylesheet" href="${root}css/${file}?v=${hash('css/' + file)}" />`).join('\n');
  const alt = alternates.map(({ lang: code, href }) => `    <link rel="alternate" hreflang="${code}" href="${escapeHtml(href)}" />`).join('\n');
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: name,
    description,
    image: ogImage,
    inLanguage: lang === 'en' ? 'en' : 'ru',
    mainEntityOfPage: canonical,
    author: { '@type': 'Person', name: hero, url: siteUrl, jobTitle: page.role[lang] },
    isPartOf: { '@type': 'WebSite', name: hero, url: siteUrl },
    about: role || undefined,
  };
  const languageSwitch = alternates.length > 1
    ? `<a class="link link--inline" href="${escapeHtml(alternates.find(item => item.lang !== lang).href)}" hreflang="${alternates.find(item => item.lang !== lang).lang}">${lang === 'ru' ? 'EN' : 'RU'}</a>`
    : '';
  const back = page.back[lang];
  const footerMeta = page.footer.meta[lang];
  const footerNote = page.footer.note[lang];
  const contacts = page.contacts.map(row => `<a href="${escapeHtml(row.url)}"${/^https?:/i.test(row.url) ? ' target="_blank" rel="noopener noreferrer"' : ''}>${escapeHtml(row.label[lang])}</a>`).join('');
  return `<!doctype html>
<html lang="${lang}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <meta name="author" content="${escapeHtml(hero)}" />
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
    <link rel="canonical" href="${escapeHtml(canonical)}" />
${alt}
    <meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)" />
    <meta name="theme-color" content="#000000" media="(prefers-color-scheme: dark)" />
    <meta property="og:type" content="article" />
    <meta property="og:title" content="${escapeHtml(name)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:url" content="${escapeHtml(canonical)}" />
    <meta property="og:image" content="${escapeHtml(ogImage)}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:locale" content="${lang === 'en' ? 'en_US' : 'ru_RU'}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(name)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <meta name="twitter:image" content="${escapeHtml(ogImage)}" />
    <link rel="icon" href="${root}assets/icons/favicon.ico" />
${styles}
    <script type="application/ld+json">
${JSON.stringify(jsonLd, null, 2).replace(/</g, '\\u003c')}
    </script>
  </head>
  <body class="case-page-body">
    <script src="${root}js/theme.js?v=${hash('js/theme.js')}"></script>
    <header class="case-page__bar">
      <a class="case-page__logo" href="${root}" aria-label="${escapeHtml(hero)}">
        <img class="case-page__mark nav-mark" src="${root}assets/logos/sf-logo.svg" width="61" height="24" alt="" />
      </a>
      <nav class="case-page__nav">
        <a class="link link--inline" href="${root}#works">${escapeHtml(back)}</a>
        ${languageSwitch}
      </nav>
    </header>
    <main class="case-page__main">
      <article class="case-modal__content case-page__article">
${article}
      </article>
    </main>
    <footer class="case-page__footer">
      <div class="case-page__footer-meta">
        <p>${inlineHtml(footerMeta)}</p>
        <p class="case-page__footer-note">${inlineHtml(footerNote)}</p>
      </div>
      <div class="case-page__contacts">${contacts}</div>
    </footer>
    <script type="application/json" id="cursorLabelsData">${cursorLabelsJson(page)}</script>
    <script src="${root}js/cursor-bubble.js?v=${hash('js/cursor-bubble.js')}"></script>
    <script src="${root}js/hover-hue.js?v=${hash('js/hover-hue.js')}"></script>
  </body>
</html>
`;
};

/* ---------- сборка ---------- */

async function main() {
  const site = await read('site.md');
  const siteSections = sections(site);
  const settings = {};
  for (const token of siteSections.get('Настройки вкладки') || []) {
    if (token.type !== 'table') continue;
    for (const row of token.rows) settings[row[0]?.text.trim()] = row[1]?.text.trim();
  }
  const siteUrl = (settings['Site URL'] || 'https://fedoroj.github.io/').replace(/\/?$/, '/');
  const heroFields = fieldsTable(siteSections.get('Главный заголовок') || []);
  const hero = { ru: heroFields['Имя']?.ru || '', en: heroFields['Имя']?.en || heroFields['Имя']?.ru || '' };
  const role = { ru: heroFields['Подзаголовок']?.ru || '', en: heroFields['Подзаголовок']?.en || heroFields['Подзаголовок']?.ru || '' };

  const contactRows = tableWith(siteSections.get('Контакты') || [], 'URL')?.rows || [];
  const contacts = contactRows
    .filter(row => row[2] && row[0])
    .map(row => ({ url: row[2], label: { ru: row[0], en: row[1] || row[0] } }));
  const footerFields = fieldsTable(siteSections.get('Футер') || []);
  const footer = {
    meta: { ru: footerFields['Метаданные']?.ru || '', en: footerFields['Метаданные']?.en || footerFields['Метаданные']?.ru || '' },
    note: { ru: footerFields['Примечание']?.ru || '', en: footerFields['Примечание']?.en || footerFields['Примечание']?.ru || '' },
  };
  const navRows = tableWith(siteSections.get('Навигация') || [], 'Якорь')?.rows || [];
  const worksLabel = navRows.find(row => row[2] === '#works');
  const back = { ru: `← ${worksLabel?.[0] || 'Работы'}`, en: `← ${worksLabel?.[1] || 'Works'}` };
  const cursorRows = tableWith(siteSections.get('Подписи курсоров') || [], 'Состояние')?.rows || [];
  const cursorLabels = {};
  for (const row of cursorRows) {
    if (!row[0]) continue;
    cursorLabels[row[0]] = { ru: row[1] || '', en: row[2] || row[1] || '' };
  }

  const items = casesFromSite(site).map(caseData);

  // Карта «md → адрес страницы»: ссылки в статьях ведут на страницы, а не на .md.
  const mdToPage = new Map();
  for (const item of items) {
    if (item.urlRu) mdToPage.set(path.posix.normalize(item.urlRu), `/cases/${item.slug}/`);
    if (item.urlEn) mdToPage.set(path.posix.normalize(item.urlEn), `/cases/${item.slug}/en/`);
  }

  const manifest = [];
  for (const item of items) {
    if (!item.urlRu) { console.warn(`Пропуск ${item.slug}: нет URL RU`); continue; }
    const ruSource = await read(item.urlRu).catch(() => null);
    if (!ruSource) { console.warn(`Пропуск ${item.slug}: не читается ${item.urlRu}`); continue; }
    const hasEnglishSection = /^## English\s*$/m.test(ruSource);
    const enSourcePath = item.urlEn && item.urlEn !== item.urlRu ? item.urlEn : null;
    const enSource = enSourcePath ? await read(enSourcePath).catch(() => null) : (hasEnglishSection ? ruSource : null);

    const pages = [];
    const ruUrl = `${siteUrl}cases/${item.slug}/`;
    const enUrl = enSource ? `${siteUrl}cases/${item.slug}/en/` : null;
    const alternates = [{ lang: 'ru', href: ruUrl }];
    if (enUrl) alternates.push({ lang: 'en', href: enUrl });

    const context = { hero, role, footer, contacts, back, siteUrl, cursorLabels };
    pages.push({
      lang: 'ru', dir: `cases/${item.slug}`, source: item.urlRu,
      article: renderMarkdown(ruSource, item.urlRu, 'ru', mdToPage),
      canonical: ruUrl, alternates, ogImage: `${siteUrl}cases/${item.slug}/og.jpg`, ...context,
    });
    if (enSource) {
      pages.push({
        lang: 'en', dir: `cases/${item.slug}/en`, source: enSourcePath || item.urlRu,
        article: renderMarkdown(enSource, enSourcePath || item.urlRu, 'en', mdToPage),
        canonical: enUrl, alternates, ogImage: `${siteUrl}cases/${item.slug}/og.jpg`, ...context,
      });
    }

    for (const page of pages) {
      const output = path.join(ROOT, page.dir, 'index.html');
      await mkdir(path.dirname(output), { recursive: true });
      await writeFile(output, pageHtml(item, page), 'utf8');
      manifest.push({ loc: page.canonical, source: page.source.replace(/\\/g, '/'), cover: item.cover, og: `cases/${item.slug}/og.jpg` });
    }
    console.log(`  ${item.slug}: ${pages.length} стр.`);
  }

  // Один og.jpg на кейс: кроп обложки, генерация — scripts/build_og.py.
  const og = [...new Map(manifest.map(entry => [entry.og, entry])).values()];
  await writeFile(path.join(ROOT, 'cases', 'pages.json'),
    JSON.stringify({ pages: manifest, og }, null, 2) + '\n', 'utf8');
  console.log(`Страниц кейсов: ${manifest.length}; og-картинок: ${og.length}`);
}

main().catch(error => { console.error(error); process.exit(1); });

/* Загрузка контента: запускается в <head>, до стилей, шрифтов и просмотрщика.
   Резервные переводы нужны даже тогда, когда сам site.md недоступен. */
(() => {
  'use strict';
  const defaults = {
    'Загрузка': { ru: 'Загружаем контент…', en: 'Loading content…' },
    'Ошибка': { ru: 'Не удалось загрузить контент. Попробуйте обновить страницу.', en: 'Could not load content. Please reload the page.' },
    'Обновить': { ru: 'Обновить страницу', en: 'Reload page' }
  };
  let labels = { ...defaults };
  // Локально контент читается всегда заново (правки видны сразу), на сайте — из кэша
  // с проверкой свежести: GitHub Pages отдаёт файл повторно только после max-age.
  const localPreview = ['localhost', '127.0.0.1', '[::1]', ''].includes(location.hostname);
  const cachePolicy = localPreview ? 'no-store' : 'default';
  async function fetchMarkdown(address) {
    // Один повтор при временном сетевом сбое; таймаут действует и на тело ответа.
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await fetch(address, { cache: cachePolicy, priority: 'high', signal: AbortSignal.timeout(10000) });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return await response.text();
      } catch (error) { if (attempt) throw error; }
    }
  }
  const firstRequest = location.protocol === 'file:' ? null : fetchMarkdown(new URL('site.md', document.baseURI))
    .then(source => ({ source }), error => ({ error }));
  let firstConsumed = false;
  function label(node, key) {
    node.dataset.contentLabel = key;
    const value = labels[key] || defaults[key];
    node.textContent = value[document.documentElement.lang === 'en' ? 'en' : 'ru'];
  }
  function updateLabels() {
    document.querySelectorAll('[data-content-label]').forEach(node => label(node, node.dataset.contentLabel));
  }
  function skeletonKind(container) {
    if (!container) return 'generic';
    if (container.id === 'heroLoading') return 'hero';
    if (container.classList.contains('works-list')) return 'works';
    if (container.classList.contains('publications-grid')) return 'publications';
    if (container.classList.contains('gallery-grid')) return 'gallery';
    if (container.id === 'aboutContent') return 'about';
    if (container.classList.contains('contact-links')) return 'contacts';
    return 'generic';
  }
  // Формы повторяют блоки страницы: аватарка и кнопки hero, карточка работы,
  // сетка артефактов/публикаций, тексты «Обо мне» и крупные контакты.
  function skeletonMarkup(kind) {
    const repeat = (count, html) => Array.from({ length: count }, () => html).join('');
    if (kind === 'hero') return `
      <div class="skeleton-shape skeleton-hero__name"></div>
      <div class="skeleton-shape skeleton-hero__subtitle"></div>
      <div class="skeleton-shape skeleton-hero__avatar"></div>
      <div class="skeleton-shape skeleton-hero__line"></div>
      <div class="skeleton-shape skeleton-hero__line skeleton-hero__line--short"></div>
      <div class="skeleton-shape skeleton-hero__status"></div>
      <div class="skeleton-shape skeleton-hero__button"></div>
      <div class="skeleton-shape skeleton-hero__button"></div>
      <div class="skeleton-shape skeleton-hero__link"></div>`;
    if (kind === 'works') return repeat(2, `<div class="skeleton-work">
        <div class="skeleton-shape skeleton-work__title"></div>
        <div class="skeleton-shape skeleton-work__meta"></div>
        <div class="skeleton-shape skeleton-work__line"></div>
        <div class="skeleton-shape skeleton-work__line skeleton-work__line--short"></div>
        <div class="skeleton-tags"><i class="skeleton-shape"></i><i class="skeleton-shape"></i><i class="skeleton-shape"></i></div>
        <div class="skeleton-shape skeleton-work__media"></div>
      </div>`);
    if (kind === 'gallery' || kind === 'publications') return repeat(kind === 'gallery' ? 4 : 3, `<div class="skeleton-tile">
        <div class="skeleton-shape skeleton-tile__media"></div>
        <div class="skeleton-shape skeleton-tile__line"></div>
        <div class="skeleton-shape skeleton-tile__line skeleton-tile__line--short"></div>
      </div>`);
    if (kind === 'about') return repeat(3, `<div class="skeleton-about__block">
        <div class="skeleton-shape skeleton-about__heading"></div>
        <div class="skeleton-shape skeleton-about__line"></div>
        <div class="skeleton-shape skeleton-about__line"></div>
        <div class="skeleton-shape skeleton-about__line skeleton-about__line--short"></div>
      </div>`);
    if (kind === 'contacts') return `
      <div class="skeleton-shape skeleton-contact skeleton-contact--wide"></div>
      <div class="skeleton-shape skeleton-contact skeleton-contact--mid"></div>
      <div class="skeleton-shape skeleton-contact skeleton-contact--short"></div>`;
    return repeat(3, `<div class="skeleton-shape skeleton-generic__line"></div>`);
  }
  function panel(container, failed = false) {
    const box = document.createElement('div'); box.className = 'content-state';
    box.dataset.contentState = failed ? 'error' : 'loading'; box.setAttribute('role', 'status');
    if (!failed) {
      const kind = skeletonKind(container);
      box.classList.add('content-skeleton', 'content-skeleton--' + kind);
      box.innerHTML = skeletonMarkup(kind);
      const status = document.createElement('span'); status.className = 'content-state__status'; label(status, 'Загрузка'); box.append(status);
      container.replaceChildren(box); container.setAttribute('aria-busy', 'true');
      return;
    }
    const message = document.createElement('p'); label(message, 'Ошибка'); box.append(message);
    const button = document.createElement('button'); button.type = 'button';
    button.className = 'btn btn--secondary btn--neutral btn--outline btn--l';
    label(button, 'Обновить'); button.addEventListener('click', () => location.reload()); box.append(button);
    container.replaceChildren(box); container.setAttribute('aria-busy', 'false');
  }
  const blocks = ['#heroLoading', '.works-list', '#gallery > .gallery-grid', '#aboutContent', '.publications-grid', '.contact-links'];
  function caseSkeleton(container) {
    const box = document.createElement('div');
    box.className = 'case-skeleton article-media';
    box.setAttribute('role', 'status');
    const message = document.createElement('span');
    message.className = 'case-skeleton__status';
    label(message, 'Загрузка');
    box.append(message);
    const shapes = document.createElement('div');
    shapes.setAttribute('aria-hidden', 'true');
    // Порядок как в статье: сначала медиа, под ним заголовок, затем текст.
    shapes.innerHTML = `
      <div class="case-skeleton__shape case-skeleton__media"></div>
      <div class="case-skeleton__copy">
        <div class="case-skeleton__shape case-skeleton__title"></div>
      </div>
      <div class="case-skeleton__copy">
        <div class="case-skeleton__shape case-skeleton__line"></div>
        <div class="case-skeleton__shape case-skeleton__line"></div>
        <div class="case-skeleton__shape case-skeleton__line case-skeleton__line--short"></div>
      </div>`;
    box.append(shapes);
    container.replaceChildren(box);
    container.setAttribute('aria-busy', 'true');
  }
  const texts = new Map();
  window.ContentState = {
    async read(address) {
      if (!firstConsumed && firstRequest && new URL(address).pathname === new URL('site.md', document.baseURI).pathname) {
        firstConsumed = true;
        const key = String(address);
        const result = await firstRequest;
        if (!result.error) {
          texts.set(key, Promise.resolve(result.source));
          return result.source;
        }
        throw result.error;
      }
      // Один запрос на файл: предзагрузка при наведении и открытие окна
      // используют уже полученный текст, а не качают статью дважды.
      // Ключ приводим к строке: адрес приходит и как URL, и как строкой.
      const key = String(address);
      if (texts.has(key)) return texts.get(key);
      const request = fetchMarkdown(address);
      texts.set(key, request);
      try { return await request; } catch (error) { texts.delete(key); throw error; }
    },
    configure(values) { labels = { ...defaults, ...values }; updateLabels(); },
    panel,
    caseSkeleton,
    failEmptyBlocks() {
      blocks.forEach(selector => {
        const node = document.querySelector(selector);
        if (!node.dataset.contentLoaded && (!node.children.length || node.querySelector(':scope > .content-state'))) panel(node, true);
      });
    }
  };
  document.addEventListener('languagechange', updateLabels);
  document.addEventListener('DOMContentLoaded', () => {
    blocks.forEach(selector => {
      const node = document.querySelector(selector);
      if (!node.dataset.contentLoaded && !node.children.length) panel(node);
    });
    // Если основной скрипт не выполнился, пустые блоки не останутся вечной загрузкой.
    setTimeout(() => window.ContentState.failEmptyBlocks(), 22000);
    const watched = new WeakMap();
    const watchedMedia = new Set();
    // До первого скролла грузим видео только в первом экране. Иначе короткая
    // вёрстка в момент загрузки «подносит» дальние карточки к экрану и
    // запускает мегабайты раньше времени.
    let scrolled = false;
    const rootMargin = 300;
    function isNear(media) {
      const rect = media.getBoundingClientRect();
      return rect.bottom > -rootMargin && rect.top < innerHeight + rootMargin;
    }
    // Видео-превью: грузим у экрана, иначе обрываем загрузку и оставляем постер.
    function syncPreview(media, near) {
      if (!media.matches('video[data-site-preview]')) return;
      const canLoad = near && (scrolled || media.getBoundingClientRect().top < innerHeight);
      if (!canLoad) { media.pause(); return; }
      if (media.dataset.previewSrc) {
        media.src = media.dataset.previewSrc; delete media.dataset.previewSrc;
        // Запуск решает cases.js: беззвучные играют сами, со звуком — нет.
        if (window.applyVideoAutoplay) window.applyVideoAutoplay();
        return;
      }
      // Ролик уже загружен, но был поставлен на паузу за пределами экрана:
      // при возврате запускаем снова (звуковые не трогаем).
      if (!media.dataset.autoplayBlocked && !document.hidden && !document.querySelector('.fancybox__container')) {
        media.play().catch(() => {});
      }
    }
    const markScrolled = () => {
      if (scrolled) return;
      scrolled = true;
      // После первого скролла догружаем то, что уже оказалось на экране.
      watchedMedia.forEach(media => syncPreview(media, isNear(media)));
    };
    addEventListener('scroll', markScrolled, { passive: true });
    addEventListener('pointerdown', markScrolled, { passive: true });
    addEventListener('keydown', markScrolled);
    const nearScreen = new IntersectionObserver(entries => entries.forEach(entry => {
      const media = entry.target, state = watched.get(media);
      if (!state || !media.isConnected) return;
      state.near = entry.isIntersecting;
      syncPreview(media, entry.isIntersecting);
      if (state.near && state.slot.dataset.mediaState === 'loading') state.startTimer();
    }), { rootMargin: '300px' });
    function watch(media) {
      // Fancybox сам управляет загрузкой/ошибками и геометрией своих медиа.
      if (watched.has(media) || media.closest('.logo, .fancybox__container')) return;
      watchedMedia.add(media);
      // У обложек используем существующую рамку, чтобы не менять размеры и hover.
      let slot = media.parentElement;
      // У аватарки медиа лежит во внутренней обёртке с маской, а состояние
      // загрузки и кнопка плея живут на самой кнопке .avatar.
      const avatar = media.closest('.avatar');
      if (avatar && slot !== avatar) {
        slot = avatar;
      } else if (!slot.matches('.avatar, .work-figure__link, .gallery-item > a, .publication-image')) {
        slot = document.createElement('span'); slot.className = 'media-slot';
        media.replaceWith(slot); slot.append(media);
      }
      // Элемент, в котором обязано оставаться медиа: у аватарки это обёртка.
      const holder = media.parentElement;
      slot.classList.add('media-state');
      slot.querySelectorAll(':scope > .media-state__message').forEach(node => node.remove());
      const message = document.createElement('span'); message.className = 'media-state__message';
      message.setAttribute('role', 'status'); slot.append(message);
      let timer;
      const state = { slot, near: false, startTimer() {
        if (!timer && media.getAttribute('src') && (media.tagName === 'IMG' || media.autoplay || !media.paused)) {
          timer = setTimeout(() => set('error'), 30000);
        }
      } };
      watched.set(media, state);
      function ratio() {
        if (!media.isConnected || media.parentElement !== holder) return;
        const width = media.naturalWidth || media.videoWidth || Number(media.getAttribute('width'));
        const height = media.naturalHeight || media.videoHeight || Number(media.getAttribute('height'));
        if (width && height) slot.style.setProperty('--media-ratio', `${width} / ${height}`);
      }
      function set(value) {
        // События старого файла после смены обложки не меняют состояние новой.
        if (!media.isConnected || media.parentElement !== holder) return;
        clearTimeout(timer); timer = null;
        ratio(); slot.dataset.mediaState = value;
        // Аватарка проявляется один раз; дальнейшие loading не прячут её снова.
        if (value === 'ready' && slot.classList.contains('avatar')) slot.classList.add('is-revealed');
        // Загрузку показывает skeleton; текст нужен только при ошибке медиа.
        message.hidden = value !== 'error';
        slot.setAttribute('aria-busy', String(value === 'loading'));
        if (value === 'error') label(message, 'Ошибка');
      }
      function reset() { set('loading'); if (state.near) state.startTimer(); }
      state.reset = reset;
      state.dispose = () => { clearTimeout(timer); state.near = false; message.remove(); }; 
      media.addEventListener('error', () => set('error'));
      media.querySelectorAll('source').forEach(source => source.addEventListener('error', () => set('error')));
      media.addEventListener('load', () => set('ready'));
      media.addEventListener('loadeddata', () => set('ready'));
      media.addEventListener('loadedmetadata', () => {
        ratio();
        // Плеер статьи/«О себе» с preload=metadata уже доступен для запуска.
        if (!media.matches('[data-site-preview]')) set('ready');
      });
      media.addEventListener('emptied', reset);
      media.addEventListener('loadstart', () => { if (state.near) state.startTimer(); });
      media.addEventListener('playing', () => set('ready'));
      reset();
      if (media.tagName === 'IMG' && media.complete && media.currentSrc) set(media.naturalWidth ? 'ready' : 'error');
      if (media.tagName === 'VIDEO' && media.error) set('error');
      else if (media.readyState >= (media.matches('[data-site-preview]') ? 2 : 1)) set('ready');
      nearScreen.observe(media);
    }
    function scan(node) {
      if (node.nodeType !== 1) return;
      if (node.matches('img, video')) watch(node);
      node.querySelectorAll('img, video').forEach(watch);
    }
    scan(document.body);
    new MutationObserver(records => records.forEach(record => {
      if (record.type === 'attributes') watched.get(record.target)?.reset();
      else {
        record.addedNodes.forEach(scan);
        record.removedNodes.forEach(node => {
          if (node.nodeType !== 1 || node.isConnected) return;
          [node, ...node.querySelectorAll('img, video')].forEach(media => {
            nearScreen.unobserve(media);
            // Не держим таймеры удалённых карточек после обновления Markdown.
            const state = watched.get(media); if (state) state.dispose();
          });
        });
      }
    })).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
  });
})();

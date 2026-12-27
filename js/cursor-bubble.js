/* Пузырь-подпись у курсора на двух языках.
   Новые SVG-курсоры идут без вшитых подписей, поэтому подпись рисует этот
   скрипт: она следует за курсором без инерции, появляется над элементом с
   курсорным состоянием, печатает текст по буквам и живёт в top layer, чтобы
   быть видимой и в окне кейса, и в просмотрщике. */
(() => {
  'use strict';

  // Запасные подписи; основные приходят из site.md («Подписи курсоров»).
  const labels = {
    default: { ru: 'Вы', en: 'You' },
    link: { ru: 'Перейти', en: 'Go' },
    logo: { ru: 'На главную', en: 'Go to main' },
    email: { ru: 'Копировать\nпочту', en: 'Copy email' },
    avatar: { ru: 'Ну да, не\n3D голова', en: 'Watch video' },
    theme: { ru: 'Сменить тему', en: 'Change theme' },
    lang: { ru: 'Switch to English', en: 'Переключить\nна Русский' },
    top: { ru: 'Наверх', en: 'To the top' }
  };
  const STATES = ['default', 'link', 'logo', 'email', 'avatar', 'close', 'text', 'zoom'];
  // Псевдосостояния для подписи: цвет и курсор те же, что у link.
  const STYLE_STATE = { theme: 'link', lang: 'link', top: 'link' };
  // Геометрия из макета: пузырь +20px от левого края кадра курсора 24×24 и
  // вплотную под ним (без вертикального зазора).
  const LEFT_OFFSET = 20;
  const FRAME = 24;
  const EDGE = 8;
  // Сдвиг кадра 24×24 относительно точки клика: хотспот стрелки/ладони стоит
  // на видимом кончике, а кадр начинается левее и выше него. Пузырь обязан
  // оставаться на +20/+24 от кадра, поэтому вычитаем этот сдвиг.
  const CURSOR_SHIFT = {
    default: [5, 3], link: [5.885, 4], logo: [5.885, 4],
    theme: [5.885, 4], lang: [5.885, 4], top: [5.885, 4]
  };
  const TYPE_STEP = 30; // мс на символ
  const LINE_GAP = 60; // мс между строками

  const bubble = document.createElement('div');
  bubble.className = 'cursor-bubble';
  bubble.setAttribute('aria-hidden', 'true');
  const supportsPopover = typeof bubble.showPopover === 'function';
  if (supportsPopover) bubble.setAttribute('popover', 'manual');
  const box = document.createElement('div');
  box.className = 'cursor-bubble__box';
  bubble.append(box);
  document.body.append(bubble);

  let visible = false;
  let currentState = null;
  let pointerX = 0;
  let pointerY = 0;
  let boxWidth = 0;
  let boxHeight = 0;
  let pointerType = '';
  let hasPointer = false;
  let lastTarget = null;
  let lastFlip = '';

  const language = () => document.documentElement.lang === 'en' ? 'en' : 'ru';
  const normalize = value => String(value || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/\r/g, '')
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
    .join('\n');

  function configureLabels(values) {
    if (!values) return;
    Object.keys(values).forEach(key => {
      const value = values[key];
      if (!value) return;
      const ru = normalize(value.ru);
      const en = normalize(value.en || value.ru);
      if (ru || en) labels[key] = { ru: ru || en, en: en || ru };
    });
    retype();
  }
  window.configureCursorLabels = configureLabels;

  // Статические страницы кейсов кладут подписи в JSON-блок рядом со скриптом.
  const embedded = document.getElementById('cursorLabelsData');
  if (embedded) {
    try { configureLabels(JSON.parse(embedded.textContent)); } catch (error) {}
  }

  function labelFor(state) {
    const entry = labels[state];
    if (!entry) return '';
    const code = language();
    return normalize(entry[code] || entry.ru || '');
  }

  const fileState = Object.create(null);
  function fileOf(url) {
    try { return decodeURIComponent(url.split('/').pop().split('?')[0].split('#')[0]); }
    catch (error) { return url.split('/').pop().split('?')[0]; }
  }
  function refreshStateMap() {
    const style = getComputedStyle(document.documentElement);
    STATES.forEach(state => {
      let value = style.getPropertyValue('--cursor-' + state);
      let match = /url\(\s*["']?([^"')]+)["']?\s*\)/.exec(value);
      if (!match) {
        value = style.getPropertyValue('--cursor-' + state + '-' + language());
        match = /url\(\s*["']?([^"')]+)["']?\s*\)/.exec(value);
      }
      if (match) fileState[fileOf(match[1])] = state;
    });
  }
  function nearestPreference(target) {
    const nodes = [target.querySelector('#themeBtn'), target.querySelector('.lang-btn:not(.active)')].filter(Boolean);
    if (!nodes.length) return null;
    let best = null, bestDistance = Infinity;
    nodes.forEach(node => {
      const rect = node.getBoundingClientRect();
      const dx = Math.max(rect.left - pointerX, 0, pointerX - rect.right);
      const dy = Math.max(rect.top - pointerY, 0, pointerY - rect.bottom);
      const distance = dx * dx + dy * dy;
      if (distance < bestDistance) { bestDistance = distance; best = node; }
    });
    if (best === target.querySelector('#themeBtn')) return 'theme';
    return 'lang';
  }
  function stateOf(target) {
    if (!target) return null;
    if (target.closest('.fancybox__container')) return null;
    if (target.closest('#themeBtn, .fixed-theme')) return 'theme';
    if (target.closest('.lang-btn, .fixed-lang')) return 'lang';
    if (target.matches('.fixed-preferences')) return nearestPreference(target);
    if (target.closest('#backToTop')) return 'top';
    const cursor = getComputedStyle(target).cursor || '';
    const match = /url\(\s*["']?([^"')]+)["']?\s*\)/.exec(cursor);
    if (!match) return null;
    const file = fileOf(match[1]);
    if (!fileState[file]) refreshStateMap();
    return fileState[file] || null;
  }

  function renderLabel(text) {
    box.replaceChildren();
    if (!text) return;
    let delay = 0;
    text.split('\n').forEach(line => {
      const span = document.createElement('span');
      span.className = 'cursor-bubble__line';
      span.textContent = line;
      const chars = Math.max(1, Array.from(line).length);
      const duration = chars * TYPE_STEP;
      span.style.animationDuration = duration + 'ms';
      span.style.animationDelay = delay + 'ms';
      span.style.setProperty('--cursor-bubble-chars', String(chars));
      box.append(span);
      delay += duration + LINE_GAP;
    });
  }

  function showBubble() {
    if (visible) return;
    visible = true;
    bubble.classList.add('is-visible');
    if (supportsPopover && !bubble.matches(':popover-open')) {
      try { bubble.showPopover(); } catch (error) {}
    }
  }
  function hideBubble() {
    if (!visible) return;
    visible = false;
    bubble.classList.remove('is-visible');
    if (supportsPopover) {
      try { if (bubble.matches(':popover-open')) bubble.hidePopover(); } catch (error) {}
    }
  }

  // Любой другой элемент top layer (меню, диалог) показывается позже пузыря
  // и оказывается выше него, несмотря на z-index. Переоткрываем popover,
  // чтобы пузырь снова стал последним в top layer и был поверх меню.
  function raiseBubble() {
    if (!visible || !supportsPopover) return;
    try {
      if (bubble.matches(':popover-open')) bubble.hidePopover();
      bubble.showPopover();
    } catch (error) {}
  }
  window.raiseCursorBubble = raiseBubble;

  document.addEventListener('toggle', event => {
    if (event.target === bubble) return;
    queueMicrotask(raiseBubble);
  }, true);
  if (supportsPopover) {
    new MutationObserver(() => {
      if (visible) queueMicrotask(raiseBubble);
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['open'], subtree: true });
  }

  function measure() {
    boxWidth = box.offsetWidth;
    boxHeight = box.offsetHeight;
  }

  function place() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const shift = CURSOR_SHIFT[currentState] || [0, 0];
    const frameX = pointerX - shift[0];
    const frameY = pointerY - shift[1];
    let x = frameX + LEFT_OFFSET;
    let y = frameY + FRAME;
    let flipX = false;
    let flipY = false;
    // У правого края разворачиваем влево, у нижнего — вверх; подпись всегда читается.
    if (x + boxWidth > vw - EDGE) {
      x = frameX + FRAME - LEFT_OFFSET - boxWidth;
      flipX = true;
    }
    if (x < EDGE) x = EDGE;
    if (x + boxWidth > vw - EDGE) x = Math.max(EDGE, vw - EDGE - boxWidth);
    if (y + boxHeight > vh - EDGE) {
      y = frameY - boxHeight;
      flipY = true;
    }
    if (y < EDGE) y = EDGE;
    if (y + boxHeight > vh - EDGE) y = Math.max(EDGE, vh - EDGE - boxHeight);
    // Угол 2px остаётся ближайшим к курсору: при развороте зеркалим скругления.
    const flip = flipX && flipY ? 'xy' : flipX ? 'x' : flipY ? 'y' : '';
    if (flip !== lastFlip) {
      lastFlip = flip;
      if (flip) box.dataset.flip = flip;
      else delete box.dataset.flip;
    }
    bubble.style.transform = 'translate3d(' + x + 'px, ' + y + 'px, 0)';
  }

  function retype() {
    if (!visible || !currentState || !hasPointer) return;
    const text = labelFor(currentState);
    if (!text) { hideBubble(); return; }
    renderLabel(text);
    measure();
    place();
  }

  function applyState(state) {
    if (state === currentState) {
      if (visible) place();
      return;
    }
    currentState = state;
    if (!state) { hideBubble(); return; }
    const text = labelFor(state);
    if (!text) { hideBubble(); return; }
    box.dataset.state = STYLE_STATE[state] || state;
    renderLabel(text);
    showBubble();
    measure();
    place();
  }

  function reset() {
    currentState = null;
    lastTarget = null;
    hideBubble();
  }

  function handlePointer(event) {
    if (event.pointerType === 'touch') {
      if (hasPointer || visible || currentState) { hasPointer = false; pointerType = 'touch'; reset(); }
      return;
    }
    pointerType = event.pointerType || 'mouse';
    hasPointer = true;
    pointerX = event.clientX;
    pointerY = event.clientY;
    const target = event.target instanceof Element ? event.target : document.documentElement;
    if (target !== lastTarget || !visible) {
      lastTarget = target;
      applyState(stateOf(target));
    } else {
      place();
    }
  }

  document.addEventListener('pointermove', handlePointer, { passive: true });
  // Сырые обновления указателя приходят чаще кадров и без coalescing:
  // двигаем только transform, без чтения DOM и смены состояния, чтобы пузырь
  // встал на новую точку до отрисовки кадра и не отставал от курсора.
  if ('onpointerrawupdate' in window) {
    window.addEventListener('pointerrawupdate', event => {
      if (event.pointerType === 'touch') return;
      if (event.pointerType) pointerType = event.pointerType;
      hasPointer = true;
      pointerX = event.clientX;
      pointerY = event.clientY;
      if (visible) place();
    }, { passive: true, capture: true });
  }
  document.addEventListener('pointerdown', event => {
    if (event.pointerType === 'touch') { hasPointer = false; pointerType = 'touch'; reset(); }
  }, { passive: true });
  // В просмотрщике галереи кастомный пузырь тоже не нужен.
  new MutationObserver(() => {
    if (visible && document.querySelector('.fancybox__container')) reset();
  }).observe(document.body, { childList: true });
  document.documentElement.addEventListener('pointerleave', reset);
  window.addEventListener('blur', reset);
  document.addEventListener('visibilitychange', () => { if (document.hidden) reset(); });

  let scrollFrame = 0;
  window.addEventListener('scroll', () => {
    if (!hasPointer || pointerType === 'touch' || scrollFrame) return;
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0;
      if (!hasPointer || pointerType === 'touch') return;
      if (pointerX < 0 || pointerY < 0 || pointerX > window.innerWidth || pointerY > window.innerHeight) return;
      const target = document.elementFromPoint(pointerX, pointerY);
      if (!target) { reset(); return; }
      lastTarget = target;
      applyState(stateOf(target));
    });
  }, { passive: true, capture: true });

  document.addEventListener('languagechange', () => {
    refreshStateMap();
    if (!hasPointer) return;
    const target = document.elementFromPoint(pointerX, pointerY) || lastTarget;
    if (target) {
      lastTarget = target;
      const state = stateOf(target);
      if (state !== currentState) { applyState(state); return; }
    }
    retype();
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => { if (visible) { measure(); place(); } });
  }
})();

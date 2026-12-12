/* Пока курсор стоит на ссылке, красный ховер плавно смещает оттенок по
   кругу HSL. Ушли — счётчик возвращается к нынешнему красному. Кнопки не
   участвуют: у них свой кастомный ховер. Скроллбар и ошибка тоста тоже
   остаются красными. Стартовый оттенок — --palette-red-base. */
(() => {
  'use strict';
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const root = document.documentElement;
  // Оттенок --palette-red-base: hsl(1.36deg 77.19% 55.29%).
  const START = 1.36;
  const SPEED = 0.12; // градусов за кадр, ~7°/с
  // Кадры-ссылки в просмотрщике и кнопки-ссылки (.btn) красного ховера
  // не имеют — их пропускаем, у кнопок свой кастомный ховер.
  const INTERACTIVE = 'a:not([data-fancybox]):not(.btn), .logo, #themeBtn, .lang-btn';

  root.classList.add('hover-hue');

  let hue = START;
  let frame = 0;
  let current = null;

  function tick() {
    hue = (hue + SPEED) % 360;
    root.style.setProperty('--hover-hue', hue + 'deg');
    frame = requestAnimationFrame(tick);
  }

  function start() {
    if (frame) return;
    frame = requestAnimationFrame(tick);
  }

  function stop() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    hue = START;
    root.style.removeProperty('--hover-hue');
  }

  function interactive(node) {
    return node instanceof Element ? node.closest(INTERACTIVE) : null;
  }

  document.addEventListener('pointerover', event => {
    const next = interactive(event.target);
    if (!next || next === current) return;
    current = next;
    start();
  });

  document.addEventListener('pointerout', event => {
    if (!current) return;
    if (current.contains(event.relatedTarget)) return;
    current = null;
    stop();
  });

  // Вкладка ушла в фон — не крутим счётчик впустую.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { current = null; stop(); }
  });
  window.addEventListener('blur', () => { current = null; stop(); });

  /* ---------- Фон выделения ----------
     Пока текст выделен, фон ::selection плавно меняет оттенок, стартуя
     с нынешнего зелёного. Оттенок, насыщенность и светлоту берём из
     --palette-green-lime, чтобы палитра оставалась единственным источником. */
  const selectionStart = (() => {
    const probe = document.createElement('span');
    probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;color:var(--palette-green-lime)';
    document.body.append(probe);
    const rgb = (getComputedStyle(probe).color.match(/[\d.]+/g) || []).map(Number).slice(0, 3);
    probe.remove();
    const [r, g, b] = rgb.map(value => value / 255);
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const lightness = (max + min) / 2;
    if (max === min) return { hue: 0, saturation: 0, lightness };
    const delta = max - min;
    const saturation = lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);
    let hue;
    if (max === r) hue = (g - b) / delta + (g < b ? 6 : 0);
    else if (max === g) hue = (b - r) / delta + 2;
    else hue = (r - g) / delta + 4;
    return { hue: hue * 60, saturation: saturation * 100, lightness: lightness * 100 };
  })();

  const SELECTION_SPEED = 0.12;
  let selectionHue = selectionStart.hue;
  let selectionFrame = 0;

  function selectionActive() {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || !selection.rangeCount) return false;
    if (!String(selection).trim()) return false;
    const node = selection.getRangeAt(0).commonAncestorContainer;
    const element = node.nodeType === 1 ? node : node.parentElement;
    return !!element && !element.closest('input, textarea, select, [contenteditable="true"]');
  }

  function paintSelection() {
    selectionHue = (selectionHue + SELECTION_SPEED) % 360;
    root.style.setProperty('--color-selection-background',
      `hsl(${selectionHue} ${selectionStart.saturation}% ${selectionStart.lightness}%)`);
    selectionFrame = requestAnimationFrame(paintSelection);
  }

  function startSelection() {
    if (selectionFrame) return;
    selectionFrame = requestAnimationFrame(paintSelection);
  }

  function stopSelection() {
    if (selectionFrame) cancelAnimationFrame(selectionFrame);
    selectionFrame = 0;
    selectionHue = selectionStart.hue;
    root.style.removeProperty('--color-selection-background');
  }

  document.addEventListener('selectionchange', () => {
    if (selectionActive()) startSelection();
    else stopSelection();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopSelection(); });
  window.addEventListener('blur', stopSelection);
})();

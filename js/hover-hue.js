/* ?hover=hue — прототип: пока курсор стоит на ссылке или кнопке, красный
   ховер плавно смещает оттенок по кругу HSL. Ушли — счётчик возвращается
   к нынешнему красному. Цвет скроллбара не участвует.
   Включается только флагом, по умолчанию скрипт ничего не делает. */
(() => {
  'use strict';
  if (new URLSearchParams(location.search).get('hover') !== 'hue') return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const root = document.documentElement;
  // Оттенок --palette-red-base: hsl(1.36deg 77.19% 55.29%).
  const START = 1.36;
  const SPEED = 0.12; // градусов за кадр, ~7°/с
  const INTERACTIVE = 'a, button, [role="button"]';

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
})();

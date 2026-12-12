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
  const INTERACTIVE = 'a:not([data-fancybox]):not(.btn)';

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

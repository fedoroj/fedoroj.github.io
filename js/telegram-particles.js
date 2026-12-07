/* Пыль на кнопках Telegram: мелкие частицы поднимаются за текстом кнопки.
   Механика и константы из joipro (github.com/mishanaer/joipro, MIT):
   speed 1x и 32 частицы в воздухе одновременно. Без зависимостей и таймеров:
   один requestAnimationFrame, который работает только пока кнопка видна
   и на неё наведён курсор (на телефоне — сразу, пока кнопка на экране).
   Компактная кнопка в шапке получает те же частицы, но мельче и с меньшим
   отступом, чтобы пыль не превращалась в шум на 32 px высоты. */
(() => {
  'use strict';

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // Параметры из joipro-motion: число частиц, время жизни и геометрия.
  const COUNT = 32;
  const LIFE = 0.7;
  const PEAK = 0.55;
  const SPEED_MIN = 3;
  const SPEED_RANGE = 7.8;
  const RADIUS_MIN = 0.45;
  const RADIUS_RANGE = 0.7;
  const MAX = 1000;

  // Тот же хеш, что в joipro: частица полностью описывается своим номером.
  function hash(index, channel) {
    let value = Math.imul(index ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(channel + 1, 0xc2b2ae35);
    value = Math.imul(value ^ (value >>> 15), 0x2c1b3c6d);
    value = Math.imul(value ^ (value >>> 12), 0x297a2d39);
    return ((value ^ (value >>> 15)) >>> 0) / 4294967296;
  }

  function particlesAt(time, w, h, inset, radiusScale) {
    const spanX = w - inset * 2;
    const spanY = h - inset * 2;
    if (spanX <= 0 || spanY <= 0) return [];
    const rate = Math.min(COUNT, MAX) / LIFE;
    const particles = [];
    const first = Math.floor((time - LIFE) * rate) - 1;
    const last = Math.floor(time * rate);
    for (let index = first; index <= last; index += 1) {
      const age = time - (index + hash(index, 0)) / rate;
      if (age < 0 || age >= LIFE) continue;
      const progress = age / LIFE;
      particles.push({
        x: inset + hash(index, 1) * spanX,
        y: inset + hash(index, 2) * spanY -
          (SPEED_MIN + hash(index, 3) * SPEED_RANGE) * age,
        radius: (RADIUS_MIN + hash(index, 4) * RADIUS_RANGE) * radiusScale * (1 - progress / 2),
        alpha: progress < PEAK ? progress / PEAK : (1 - progress) / (1 - PEAK)
      });
    }
    return particles;
  }

  function setup(button, options) {
    if (!button) return;
    const inset = options.inset;
    const radiusScale = options.radiusScale;

    const canvas = document.createElement('canvas');
    canvas.className = 'btn-particles';
    canvas.setAttribute('aria-hidden', 'true');
    button.prepend(canvas);

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      canvas.remove();
      return;
    }

    let width = 0;
    let height = 0;
    let dpr = 1;
    let frame = 0;
    let lastTime = 0;
    let clock = 0;
    let visible = true;
    let hover = false;
    let focus = false;
    const always = window.matchMedia('(hover: none), (pointer: coarse)').matches;

    function draw(time) {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#fff';
      for (const particle of particlesAt(time, width, height, inset, radiusScale)) {
        ctx.globalAlpha = particle.alpha;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function measure() {
      const rect = button.getBoundingClientRect();
      const nextWidth = Math.max(1, Math.round(rect.width));
      const nextHeight = Math.max(1, Math.round(rect.height));
      const nextDpr = Math.min(2, window.devicePixelRatio || 1);
      if (nextWidth === width && nextHeight === height && nextDpr === dpr) return;
      width = nextWidth;
      height = nextHeight;
      dpr = nextDpr;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!frame) draw(clock);
      sync();
    }

    function onScreen() {
      const rect = button.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0 &&
        rect.bottom > 0 && rect.top < window.innerHeight &&
        rect.right > 0 && rect.left < window.innerWidth;
    }

    function shouldRun() {
      return visible && (always || hover || focus);
    }

    function tick(now) {
      frame = 0;
      if (!lastTime) lastTime = now;
      clock += Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;
      draw(clock);
      if (shouldRun()) frame = requestAnimationFrame(tick);
      else lastTime = 0;
    }

    function sync() {
      visible = onScreen();
      const run = shouldRun();
      canvas.classList.toggle('is-visible', run);
      if (run) {
        if (!frame) {
          lastTime = 0;
          frame = requestAnimationFrame(tick);
        }
      } else if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
        lastTime = 0;
      }
    }

    button.addEventListener('pointerenter', () => { hover = true; sync(); });
    button.addEventListener('pointerleave', () => { hover = false; sync(); });
    button.addEventListener('focus', () => { focus = true; sync(); });
    button.addEventListener('blur', () => { focus = false; sync(); });

    // Кнопка ушла за экран — не тратим кадры, особенно на телефоне.
    let scrollScheduled = false;
    window.addEventListener('scroll', () => {
      if (scrollScheduled) return;
      scrollScheduled = true;
      requestAnimationFrame(() => { scrollScheduled = false; sync(); });
    }, { passive: true });
    // Контент из site.md приходит позже: до него у кнопки нулевой размер.
    document.addEventListener('site-content-ready', sync);
    window.addEventListener('resize', sync, { passive: true });

    // Размер меняется, когда кнопка шапки появляется после скролла.
    if ('ResizeObserver' in window) {
      new ResizeObserver(measure).observe(button);
    }

    measure();
    sync();
  }

  setup(document.getElementById('telegramCTA'), { inset: 6, radiusScale: 1 });
  setup(document.getElementById('headerContactCTA'), { inset: 4, radiusScale: 0.7 });
})();

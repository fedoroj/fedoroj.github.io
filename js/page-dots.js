/* Фоновая сетка точек: canvas под контентом, точки отталкиваются от курсора
   и вспыхивают, клик даёт расходящуюся волну. Пока курсор не двигается, точки
   гаснут, как на bencho.dev, и снова проявляются при движении. Без зависимостей
   и без таймеров: один requestAnimationFrame, который останавливается, когда
   всё успокоилось. На тач-экранах сетка не висит постоянно: тап даёт только
   волну от точки нажатия. Отключается при prefers-reduced-motion. */
(() => {
  'use strict';

  const canvas = document.querySelector('.page-dots');
  if (!canvas) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  if (reduced.matches) {
    canvas.remove();
    return;
  }
  // На тач-экранах курсора нет, поэтому сетка не висит постоянно: она
  // проявляется только на тап и расходится волной от точки нажатия.
  const touchOnly = !fine.matches;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    return;
  }

  // Параметры эффекта. Точки очень тихие в покое и заметно ярче у курсора.
  // Шаг сетки и радиус точки — как в HeroDots на bencho.dev (20 и 0.75).
  const GAP = 20;
  const REACH = 220;
  const RADIUS = 0.75;
  const PUSH = 8;
  const SPRING = (2 * Math.PI * 2.2) ** 2;
  const DAMPING = 2 * Math.sqrt(SPRING) * 0.6;
  const RIPPLES = { radius: 90, life: 0.9, force: 18, width: 20 };
  const BASE = 0.51; // насколько ярко точка светится при вспышке
  // Видимость сетки: горит, пока курсор двигается, и гаснет, когда он замер.
  const PRESENCE_HOLD = 0.45;  // секунд после последнего движения
  const PRESENCE_IN = 0.12;    // плавность появления
  const PRESENCE_OUT = 0.22;   // плавность исчезновения
  const TEXT_ALPHA = 0.6;      // доля яркости точки над текстом
  const TEXT_FADE = 0.2;       // плавность перехода к текстовой прозрачности
  // Пятна яркости: [x, y, сила] в долях от размера окна.
  const SPOTS = [
    [0.1, 0.28, 0.22], [0.9, 0.2, 0.2], [0.8, 0.88, 0.17], [0.2, 0.92, 0.13],
    [0.33, 0.06, 0.09], [0.66, 0.02, 0.1], [0.98, 0.62, 0.12], [0.02, 0.66, 0.1],
    [0.58, 0.99, 0.09], [0.4, 0.97, 0.07]
  ];

  let dots = [];
  let width = 0;
  let height = 0;
  let dpr = 1;
  let ink = [30, 30, 30];
  let themeBoost = 1.2;
  let pointerX = -9999;
  let pointerY = -9999;
  let ripples = [];
  let frameId = 0;
  let lastTime = 0;
  let lastPointerAt = 0;
  let presence = 0;
  let overText = false;
  let textAlpha = 1;

  // Цвет точек = цвет основного текста. Берём его с пробного элемента без
  // transition: у body цвет плавно меняется при смене темы, и сразу после
  // переключения getComputedStyle ещё отдаёт старый.
  const probe = document.createElement('span');
  probe.setAttribute('aria-hidden', 'true');
  probe.style.cssText = 'position:absolute;left:-9999px;top:0;color:var(--color-text-primary);transition:none;pointer-events:none';
  document.body.append(probe);

  function readInk() {
    const value = getComputedStyle(probe).color || 'rgb(0, 0, 0)';
    const numbers = value.match(/[\d.]+/g);
    if (numbers && numbers.length >= 3) ink = [+numbers[0], +numbers[1], +numbers[2]];
    themeBoost = document.documentElement.dataset.theme === 'dark' ||
      document.body.dataset.theme === 'dark' ? 1 : 1.2;
  }

  function build() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1, Math.round(rect.width));
    height = Math.max(1, Math.round(rect.height));
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    dots = [];
    const startX = (width % GAP + GAP) / 2;
    const startY = (height % GAP + GAP) / 2;
    for (let y = startY; y < height; y += GAP) {
      for (let x = startX; x < width; x += GAP) {
        let base = 0;
        for (const [sx, sy, power] of SPOTS) {
          const radius = power * Math.max(width, height * 2);
          const distance = Math.hypot(x - sx * width, (y - sy * height) * 1.4) / radius;
          base = Math.max(base, Math.exp(-distance * distance * 2.2) * power);
        }
        dots.push({ x, y, base, hot: 0, ox: 0, oy: 0, vx: 0, vy: 0 });
      }
    }
    readInk();
    schedule();
  }

  // Текст и ссылки: над ними точки чуть прозрачнее, чтобы не мешать чтению
  // и не спорить с интерактивными элементами.
  const TEXT_SELECTOR = 'p, h1, h2, h3, h4, h5, h6, li, dt, dd, figcaption, blockquote, td, th, pre, code, label, textarea, [contenteditable="true"], a[href], .section-label, .about-value, .footer-meta, .footer-note, .work-year, .work-tag, .experience-heading, .experience-date';
  function isTextTarget(target) {
    if (!(target instanceof Element)) return false;
    if (target.closest(TEXT_SELECTOR)) return true;
    const cursor = getComputedStyle(target).cursor || '';
    return /(^|,\s*)text\s*$/.test(cursor);
  }

  function schedule() {
    if (!frameId && !document.hidden) frameId = requestAnimationFrame(draw);
  }

  function draw(now) {
    frameId = 0;
    const dt = Math.min(0.033, lastTime ? (now - lastTime) / 1000 : 1 / 60);
    lastTime = now;

    // Волны живут меньше секунды.
    ripples = ripples.filter(ripple => now - ripple.at < RIPPLES.life * 1000);
    ctx.clearRect(0, 0, width, height);
    let moving = ripples.length > 0;
    const seconds = now / 1000;

    // Общая видимость сетки: появляется от движения, гаснет, когда курсор замер.
    const awake = (now - lastPointerAt) / 1000 < PRESENCE_HOLD || ripples.length > 0;
    const presenceTarget = awake ? 1 : 0;
    const step = 1 - Math.exp(-dt / (presenceTarget ? PRESENCE_IN : PRESENCE_OUT));
    presence += (presenceTarget - presence) * step;
    if (!presenceTarget && presence < 0.002) presence = 0;

    const alphaTarget = overText ? TEXT_ALPHA : 1;
    textAlpha += (alphaTarget - textAlpha) * (1 - Math.exp(-dt / TEXT_FADE));

    for (const dot of dots) {
      let tx = 0;
      let ty = 0;
      let boost = 0;

      // Отталкивание от курсора: сильнее всего вблизи, плавно гаснет к краю радиуса.
      const dx = dot.x - pointerX;
      const dy = dot.y - pointerY;
      const distance = Math.hypot(dx, dy);
      if (distance < REACH && distance > 0.01) {
        const closeness = 1 - distance / REACH;
        const push = closeness * closeness * PUSH * Math.min(1, distance / 24);
        tx += dx / distance * push;
        ty += dy / distance * push;
        boost = Math.max(boost, closeness * closeness);
      }

      // Волна от клика: кольцо расходится и толкает точки наружу.
      for (const ripple of ripples) {
        const life = (now - ripple.at) / 1000;
        const radius = RIPPLES.radius * (1 - (1 - life / RIPPLES.life) ** 3);
        const rx = dot.x - ripple.x;
        const ry = dot.y - ripple.y;
        const ring = Math.hypot(rx, ry) || 1;
        const band = Math.exp(-(((ring - radius) / RIPPLES.width) ** 2)) *
          (1 - life / RIPPLES.life) ** 1.5;
        if (band > 0.01) {
          boost = Math.max(boost, band);
          tx += rx / ring * band * RIPPLES.force;
          ty += ry / ring * band * RIPPLES.force;
        }
      }

      // Пружина возвращает точку на место.
      dot.vx += (SPRING * (tx - dot.ox) - DAMPING * dot.vx) * dt;
      dot.vy += (SPRING * (ty - dot.oy) - DAMPING * dot.vy) * dt;
      dot.ox += dot.vx * dt;
      dot.oy += dot.vy * dt;

      const target = Math.max(boost, dot.hot * Math.exp(-dt / 0.28));
      dot.hot = Math.max(target, 0.0001);
      if (Math.abs(dot.ox) > 0.02 || Math.abs(dot.oy) > 0.02 ||
        Math.abs(dot.vx) > 0.5 || Math.abs(dot.vy) > 0.5 ||
        dot.hot > 0.012) moving = true;

      const alpha = Math.max(dot.base * 0.28, dot.hot * BASE) * themeBoost * presence * textAlpha;
      if (alpha < 0.012) continue;
      const radius = RADIUS * (1 + dot.hot * 0.3);
      ctx.fillStyle = `rgba(${ink[0]}, ${ink[1]}, ${ink[2]}, ${Math.min(1, alpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(dot.x + dot.ox, dot.y + dot.oy, radius, 0, Math.PI * 2);
      ctx.fill();
      // След от курсора гаснет, поэтому обновляем время опорной точки.
      if (seconds && dot.hot > 0.012) moving = true;
    }

    // Когда курсор давно стоит, сетка погасла и всё успокоилось, цикл
    // останавливается: на экране пусто, а CPU не тратится впустую.
    const idle = now - lastPointerAt > 1200 && !ripples.length;
    if ((moving && !idle) || presence > 0.002) schedule();
    else lastTime = 0;
  }

  if (!touchOnly) window.addEventListener('pointermove', event => {
    pointerX = event.clientX;
    pointerY = event.clientY;
    overText = isTextTarget(event.target);
    lastPointerAt = performance.now();
    schedule();
  }, { passive: true });

  // На тач-экране волна появляется только от тапа: свайп и скролл её не вызывают.
  let touchStart = null;
  window.addEventListener('pointerdown', event => {
    if (touchOnly) {
      if (event.isPrimary === false) return;
      touchStart = { x: event.clientX, y: event.clientY, at: performance.now(), id: event.pointerId };
      return;
    }
    overText = isTextTarget(event.target);
    lastPointerAt = performance.now();
    ripples.push({ x: event.clientX, y: event.clientY, at: performance.now() });
    if (ripples.length > 5) ripples.shift();
    schedule();
  }, { passive: true });

  window.addEventListener('pointerup', event => {
    if (!touchOnly || !touchStart || event.pointerId !== touchStart.id) return;
    const moved = Math.hypot(event.clientX - touchStart.x, event.clientY - touchStart.y);
    const held = performance.now() - touchStart.at;
    touchStart = null;
    if (moved > 10 || held > 450) return;
    lastPointerAt = performance.now();
    ripples.push({ x: event.clientX, y: event.clientY, at: performance.now() });
    if (ripples.length > 5) ripples.shift();
    schedule();
  }, { passive: true });

  window.addEventListener('pointercancel', () => { touchStart = null; }, { passive: true });

  // Ушли из окна — сетка гаснет, точки успокаиваются, цикл останавливается.
  if (!touchOnly) document.addEventListener('pointerleave', () => {
    pointerX = -9999;
    pointerY = -9999;
    overText = false;
    lastPointerAt = 0;
    schedule();
  });

  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(build, 150);
  }, { passive: true });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { lastTime = 0; schedule(); }
  });

  // Тема переключается без перезагрузки: перечитываем цвет точек.
  new MutationObserver(() => { readInk(); schedule(); })
    .observe(document.body, { attributes: true, attributeFilter: ['data-theme'] });
  // На случай, если тему поменяли на <html>.
  new MutationObserver(() => { readInk(); schedule(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  build();
})();

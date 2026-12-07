/* Прототипы стеклянной шапки для мобильной версии.
   Включаются только по адресу: ?header=css или ?header=glassify.
   По умолчанию и в слабых условиях остаётся текущая шапка с обычным blur. */
(() => {
  'use strict';

  const params = new URLSearchParams(window.location.search);
  const variant = params.get('header');
  if (variant !== 'css' && variant !== 'glassify') return;

  const header = document.querySelector('.site-header');
  if (!header) return;

  function weakDevice() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
    if ((navigator.hardwareConcurrency || 8) <= 4) return true;
    if ((navigator.deviceMemory || 8) <= 4) return true;
    if (navigator.connection && navigator.connection.saveData) return true;
    return false;
  }

  function chromium() {
    const ua = navigator.userAgent;
    const ios = /iPad|iPhone|iPod/.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (ios) return false;
    const brands = (navigator.userAgentData && navigator.userAgentData.brands || [])
      .map(brand => brand.brand).join(' ');
    return /Chromium|Google Chrome|Microsoft Edge/.test(brands || ua);
  }

  // ?perf=low принудительно показывает текущую шапку — для проверки фолбэка.
  if (weakDevice() || params.get('perf') === 'low') {
    header.dataset.glass = 'fallback';
    return;
  }

  if (variant === 'css') {
    header.classList.add('is-glass-css');
    header.dataset.glass = 'css';
    return;
  }

  // GlassiFy использует backdrop-filter с SVG-фильтром: это Chromium.
  if (!chromium()) {
    header.dataset.glass = 'fallback';
    return;
  }

  const script = document.createElement('script');
  script.src = 'assets/vendor/glassify.js';
  script.onload = () => {
    // Атрибуты должны быть на элементе до его создания: конструктор
    // веб-компонента читает их сразу, поэтому insertAdjacentHTML, а не createElement.
    document.body.insertAdjacentHTML('beforeend',
      '<glassi-fy scale="30" blur="5" brightness="1.05"></glassi-fy>');
    header.classList.add('glassify', 'is-glass-glassify');
    header.dataset.glass = 'glassify';
  };
  script.onerror = () => {
    header.dataset.glass = 'fallback';
  };
  document.head.append(script);
})();

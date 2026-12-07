/* Тема по местному времени посетителя, без запроса часового пояса.
   07:00–20:59 — светлая; 21:00–06:59 — тёмная.
   Ручной выбор хранится только в этой вкладке, включая перезагрузку страницы.
   Скрипт подключён в начале body, до содержимого первого экрана. */
var themeStorageKey = 'serge-portfolio-tab-theme';

function resolveTheme(hour, savedTheme) {
  if (savedTheme === 'light' || savedTheme === 'dark') return savedTheme;
  return hour >= 7 && hour < 21 ? 'light' : 'dark';
}

(function initializeTheme() {
  var savedTheme = null;
  try { savedTheme = sessionStorage.getItem(themeStorageKey); } catch (error) {}
  document.body.setAttribute('data-theme', resolveTheme(new Date().getHours(), savedTheme));
})();

function updateThemeControl() {
  var button = document.getElementById('themeBtn');
  if (!button) return;
  var dark = document.body.getAttribute('data-theme') === 'dark';
  var en = document.documentElement.lang === 'en';
  var label = en
    ? (dark ? 'Switch to light theme' : 'Switch to dark theme')
    : (dark ? 'Включить светлую тему' : 'Включить тёмную тему');
  button.setAttribute('aria-label', label);
  button.title = label;
}
document.addEventListener('DOMContentLoaded', updateThemeControl);
document.addEventListener('languagechange', updateThemeControl);

var themeSwapAnimations = [];

function stopThemeSwap() {
  themeSwapAnimations.forEach(function (animation) { animation.cancel(); });
  themeSwapAnimations = [];
  var button = document.getElementById('themeBtn');
  if (button) button.classList.remove('is-theme-switching');
}

/* Переключение темы: уходящая иконка поворачивается и уменьшается,
   приходящая — поворачивается обратно и проявляется на её месте.
   Иконки лежат в одной ячейке сетки, поэтому кнопка не меняет размер. */
function animateThemeSwap(outgoing, incoming) {
  var button = document.getElementById('themeBtn');
  stopThemeSwap();
  if (!button || !outgoing || !incoming) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  button.classList.add('is-theme-switching');
  // Дать браузеру показать обе иконки до старта анимации.
  button.offsetWidth;
  var easing = 'cubic-bezier(0.2, 0.7, 0.3, 1)';
  var fadeOut = outgoing.animate([
    { transform: 'rotate(0deg) scale(1)', opacity: 1 },
    { transform: 'rotate(-90deg) scale(0.55)', opacity: 0 }
  ], { duration: 200, easing: easing, fill: 'both' });
  var fadeIn = incoming.animate([
    { transform: 'rotate(90deg) scale(0.55)', opacity: 0 },
    { transform: 'rotate(0deg) scale(1)', opacity: 1 }
  ], { duration: 320, delay: 60, easing: easing, fill: 'both' });
  themeSwapAnimations = [fadeOut, fadeIn];
  fadeIn.addEventListener('finish', function () {
    stopThemeSwap();
  }, { once: true });
}

function toggleTheme() {
  var body = document.body;
  var current = body.getAttribute('data-theme');
  var next = current === 'light' ? 'dark' : 'light';
  var outgoing = document.getElementById(current === 'light' ? 'moonIcon' : 'sunIcon');
  var incoming = document.getElementById(current === 'light' ? 'sunIcon' : 'moonIcon');
  body.setAttribute('data-theme', next);
  animateThemeSwap(outgoing, incoming);
  updateThemeControl();
  try { sessionStorage.setItem(themeStorageKey, next); } catch (error) {}
  // Завершаем только переходы оформления в этом кадре. Zoom, движение toast
  // и пульсация статуса продолжаются; следующий hover снова использует свои 750ms.
  body.getAnimations({ subtree: true }).forEach(function(animation) {
    if ('transitionProperty' in animation && /color|background|border|shadow|fill|stroke|filter/.test(animation.transitionProperty)) {
      animation.finish();
    }
  });
}

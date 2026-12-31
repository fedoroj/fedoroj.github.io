// Программный фокус при открытии модалки не должен рисовать обводку.
// Tab включает её на всём сайте, следующий клик/тап выключает.
document.addEventListener('keydown', function(event) {
  if (event.key === 'Tab') document.documentElement.classList.add('keyboard-navigation');
}, true);
document.addEventListener('pointerdown', function() {
  document.documentElement.classList.remove('keyboard-navigation');
}, true);

// Процедурные звуки из sound: один AudioContext, разблокировка первым жестом.
// Импорт не блокирует CMS; если звук недоступен, взаимодействия работают дальше.
var uiSounds = null;
import('./ui-sounds.js?v=11c0feaa3e1b').then(function(module) { uiSounds = module; }).catch(function() {});

// Ручной выбор → первый поддерживаемый язык браузера → русский.
var languageStorageKey = 'serge-portfolio-language';




// Описание для поисковиков: держим в согласии с языком интерфейса,
// чтобы сниппет в выдаче совпадал с тем, что видит посетитель.
var metaDescriptions = {
  ru: 'Портфолио продуктового дизайнера Сергея Фёдорова: кейсы в b2b, fintech, e-commerce, messaging и AI. 5+ лет в продуктовом дизайне, дизайн-системы, прототипирование, мобильные и веб-продукты. Москва.',
  en: 'Portfolio of product designer Serge Fedorov: b2b, fintech, e-commerce, messaging and AI cases. 5+ years in product design, design systems, prototyping, mobile and web products. Based in Moscow.'
};

function applyMetaLanguage(lang) {
  var description = document.querySelector('meta[name="description"]');
  if (description) description.setAttribute('content', metaDescriptions[lang]);
  var ogDescription = document.querySelector('meta[property="og:description"]');
  if (ogDescription) ogDescription.setAttribute('content', metaDescriptions[lang]);
  var twitterDescription = document.querySelector('meta[name="twitter:description"]');
  if (twitterDescription) twitterDescription.setAttribute('content', metaDescriptions[lang]);
  document.querySelectorAll('meta[property="og:locale"]').forEach(function(meta) {
    meta.setAttribute('content', lang === 'en' ? 'en_US' : 'ru_RU');
  });
}

function resolveLanguage(savedLanguage, browserLanguages) {
  if (savedLanguage === 'ru' || savedLanguage === 'en') return savedLanguage;
  for (var i = 0; i < browserLanguages.length; i++) {
    var language = browserLanguages[i].toLowerCase().split('-')[0];
    if (language === 'ru' || language === 'en') return language;
  }
  return 'ru';
}

function setLang(lang, remember) {
  if (lang !== 'ru' && lang !== 'en') return;
  document.documentElement.lang = lang;
  applyMetaLanguage(lang);
  document.querySelectorAll('.lang-btn').forEach(function(btn) {
    btn.classList.remove('active');
  });
  document.querySelector('.lang-btn[data-lang="' + lang + '"]').classList.add('active');

  document.querySelectorAll('[data-' + lang + ']').forEach(function(el) {
    el.textContent = el.getAttribute('data-' + lang);
  });
  document.querySelectorAll('[data-aria-' + lang + ']').forEach(function(el) {
    el.setAttribute('aria-label', el.getAttribute('data-aria-' + lang));
  });
  document.dispatchEvent(new Event('languagechange'));
  if (remember !== false) {
    try {
      localStorage.setItem(languageStorageKey, lang);
    } catch (error) {
      // Переключение работает и при недоступном хранилище браузера.
    }
  }
}

(function () {
  var savedLanguage = null;
  try {
    savedLanguage = localStorage.getItem(languageStorageKey);
  } catch (error) {}
  var browserLanguages = navigator.languages && navigator.languages.length
    ? navigator.languages
    : (navigator.language ? [navigator.language] : []);
  // Автоопределение не сохраняем: при следующем визите учитываем настройки браузера.
  setLang(resolveLanguage(savedLanguage, browserLanguages), false);
})();

// Длительность из метаданных: 32с / 32s, 1м 22с / 1m 22s.
function formatVideoDuration(duration, lang) {
  if (!Number.isFinite(duration) || duration <= 0) return '';
  var totalSeconds = Math.round(duration);
  var minutes = Math.floor(totalSeconds / 60);
  var seconds = totalSeconds % 60;
  var minuteUnit = lang === 'ru' ? 'м' : 'm';
  var secondUnit = lang === 'ru' ? 'с' : 's';
  if (!minutes) return seconds + secondUnit;
  return minutes + minuteUnit + (seconds ? ' ' + seconds + secondUnit : '');
}

// Запоминаем верхний слой ДО обработчиков Fancybox: он может удалить свой
// DOM при закрытии. Этот же клик/Escape не должен закрывать лежащий ниже кейс.
['click', 'keydown'].forEach(function(type) {
  document.addEventListener(type, function(event) {
    event.fromMediaViewer = !!document.querySelector('.fancybox__container') ||
      event.composedPath().some(function(node) { return node.classList?.contains('fancybox__container'); });
  }, true);
});

// Приветственная GIF и видео о себе: каждый запуск начинается заново.
(function () {
  var avatar = document.getElementById('avatar');
  var dialog = document.getElementById('aboutVideoDialog');
  var video = document.getElementById('aboutVideo');
  var duration = document.getElementById('avatarDuration');
  var time = document.getElementById('avatarTime');

  // Длительность известна заранее из манифеста (build_index.py), поэтому
  // подпись на аватарке не требует загрузки самого видео.
  function updateVideoDuration() {
    var seconds = parseFloat(video.dataset.duration) || video.duration;
    duration.setAttribute('data-en', formatVideoDuration(seconds, 'en'));
    duration.setAttribute('data-ru', formatVideoDuration(seconds, 'ru'));
    duration.textContent = duration.getAttribute('data-' + document.documentElement.lang);
    time.hidden = !duration.textContent;
  }
  video.addEventListener('loadedmetadata', updateVideoDuration);
  video.addEventListener('durationchange', updateVideoDuration);
  video.addEventListener('emptied', updateVideoDuration);
  document.addEventListener('avatar-duration', updateVideoDuration);
  updateVideoDuration();

  // Закрытие окна видео: на планшете/десктопе fade + zoom, на телефоне сразу.
  function closeAboutVideo() {
    if (!dialog.open || dialog.classList.contains('is-closing')) return;
    var animated = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!animated) { dialog.close(); return; }
    dialog.classList.add('is-closing');
    var finished = false;
    var finish = function () {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      dialog.removeEventListener('animationend', onEnd);
      dialog.classList.remove('is-closing');
      dialog.close();
    };
    var onEnd = function (event) { if (event.target === dialog) finish(); };
    dialog.addEventListener('animationend', onEnd);
    var timer = setTimeout(finish, 500);
  }

  avatar.addEventListener('click', function (event) {
    uiSounds?.playUISound('tap'); event.uiSoundHandled = true;
    // Файл грузим только здесь: до клика на странице нет 18 МБ лишних запросов.
    if (!video.getAttribute('src') && video.dataset.src) {
      video.src = video.dataset.src;
      video.load();
    }
    dialog.show();
    video.currentTime = 0;
    video.muted = false;
    video.play().catch(function () {});
  });

  dialog.querySelector('.about-video__close').addEventListener('click', function (event) {
    uiSounds?.playUISound('press'); event.uiSoundHandled = true;
    closeAboutVideo();
  });
  document.addEventListener('click', function (event) {
    if (!event.fromMediaViewer && dialog.open && (event.target === dialog || !dialog.contains(event.target)) && !avatar.contains(event.target)) {
      if (!event.uiSoundHandled && !event.target.closest('a, button')) {
        uiSounds?.playUISound('press'); event.uiSoundHandled = true;
      }
      closeAboutVideo();
    }
  });
  document.addEventListener('keydown', function (event) {
    if (!event.fromMediaViewer && dialog.open && event.key === 'Escape') {
      if (!event.defaultPrevented) uiSounds?.playUISound('press');
      event.preventDefault();
      closeAboutVideo();
    }
  });
  video.addEventListener('ended', function () { closeAboutVideo(); });
  dialog.addEventListener('close', function () {
    video.pause();
    video.currentTime = 0;
    if (dialog.contains(document.activeElement)) avatar.focus({ preventScroll: true });
  });
})();

// Scroll to Top
function scrollToTop(event) {
  uiSounds?.playUISound('click');
  if (event) event.uiSoundHandled = true;
  closeMobileMenu();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// На мобильных меню раскрывается поверх страницы, не сдвигая контент.
var mobileNav = document.querySelector('.fixed-nav');
var menuToggle = document.getElementById('menuToggle');
function closeMobileMenu(returnFocus) {
  mobileNav.classList.remove('is-open');
  menuToggle.setAttribute('aria-expanded', 'false');
  if (returnFocus) menuToggle.focus({ preventScroll: true });
  updateHeaderState();
}
menuToggle.addEventListener('click', function(event) {
  uiSounds?.playUISound('toggle'); event.uiSoundHandled = true;
  var open = mobileNav.classList.toggle('is-open');
  menuToggle.setAttribute('aria-expanded', String(open));
  updateHeaderState();
});
document.addEventListener('click', function(event) {
  if (!mobileNav.contains(event.target)) closeMobileMenu();
});
document.addEventListener('keydown', function(event) {
  if (event.key === 'Escape' && mobileNav.classList.contains('is-open')) {
    closeMobileMenu(true);
  }
});
mobileNav.addEventListener('focusout', function(event) {
  if (!mobileNav.contains(event.relatedTarget)) closeMobileMenu();
});
window.matchMedia('(max-width: 1024px)').addEventListener('change', function() {
  closeMobileMenu();
});

// Навигация по секциям.
// Обрабатываем клик сами, а не полагаемся на переход по якорю: нативный
// переход не срабатывает при программном клике (например, в превью внутри
// iframe). Прокрутку выполняем через window.scrollTo — плавность даёт
// CSS-свойство html { scroll-behavior: smooth }.
function scrollToSection(id) {
  var target = document.getElementById(id);
  if (!target) return;

  var headerOffset = 0;
  if (window.matchMedia('(max-width: 1024px)').matches) {
    var header = document.querySelector('.site-header');
    var headerStyle = getComputedStyle(header);
    // Первая строка grid — постоянная высота шапки из CSS-токенов.
    // Вторая строка — меню: во время сворачивания её высоту не учитываем.
    headerOffset = header.getBoundingClientRect().top
      + parseFloat(headerStyle.gridTemplateRows)
      + parseFloat(headerStyle.borderTopWidth)
      + parseFloat(headerStyle.borderBottomWidth);
  }
  // Координата в документе, независимо от offsetParent и отступов body.
  var targetTop = target.getBoundingClientRect().top + window.scrollY;
  window.scrollTo({ top: id === 'hero' ? 0 : Math.max(0, targetTop - headerOffset), behavior: 'smooth' });

  // Адрес оставляем чистым: якорь нужен для прокрутки, но не в строке браузера.
  cleanHash();
  updateActiveNav();
}

// Убирает #id из адреса, сохраняя путь и query. В sandbox-iframe может быть запрещено.
function cleanHash() {
  try {
    if (history.replaceState && location.hash) {
      history.replaceState(null, '', location.pathname + location.search);
    }
  } catch (e) {}
}

// Любая якорная ссылка: прокручиваем сами и не оставляем id в адресе.
// Внутри окна кейса и просмотрщика — там своя прокрутка — не вмешиваемся.
document.addEventListener('click', function(event) {
  var link = event.target.closest && event.target.closest('a[href^="#"]');
  if (!link || event.defaultPrevented) return;
  if (link.closest('#caseDialog, .fancybox__container')) return;
  var id = decodeURIComponent((link.getAttribute('href') || '').slice(1));
  // href="#" — наверх страницы, без «решётки» в адресе.
  if (!id) {
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    cleanHash();
    return;
  }
  var target = document.getElementById(id);
  if (!target) return;
  event.preventDefault();
  scrollToSection(id);
  // Фокус переносим на цель, как это делает браузер при обычном переходе.
  target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
  target.addEventListener('blur', function() { target.removeAttribute('tabindex'); }, { once: true });
});

// Открыли ссылку вида /#works: прокрутка нужна, адрес — чистый.
var initialHash = decodeURIComponent(location.hash.slice(1));
function restoreInitialAnchor() {
  if (!initialHash) return;
  var target = document.getElementById(initialHash);
  if (target) scrollToSection(initialHash);
  cleanHash();
}
window.addEventListener('load', restoreInitialAnchor);
// Контент приезжает из site.md позже, поэтому повторяем, когда он готов.
document.addEventListener('site-content-ready', restoreInitialAnchor);
// Адрес поменяли вручную (ввели #id в строке): прокручиваем и снова чистим.
window.addEventListener('hashchange', function() {
  var id = decodeURIComponent(location.hash.slice(1));
  if (id && document.getElementById(id)) scrollToSection(id);
  cleanHash();
});

function caseSheetIsOpen() {
  return document.documentElement.classList.contains('case-sheet-open');
}

// Подсвечиваем пункт меню, которому принадлежит текущая позиция.
// Пробная линия берётся от верха окна: так последняя секция
// подсвечивается и когда страница доскроллена до конца.
function updateActiveNav() {
  if (caseSheetIsOpen()) return;
  var probe = window.scrollY + 150;
  var links = Array.from(document.querySelectorAll('#primaryNavigation a'));
  var targets = links.map(function(link) {
    return document.getElementById(link.getAttribute('href').slice(1));
  }).filter(Boolean).sort(function(a, b) { return a.offsetTop - b.offsetTop; });
  var currentId = null;
  targets.forEach(function(target) { if (probe >= target.offsetTop) currentId = target.id; });
  if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2 && targets.length) {
    currentId = targets[targets.length - 1].id;
  }
  links.forEach(function(link) {
    link.classList.toggle('active', link.getAttribute('href') === '#' + currentId);
  });
}

document.getElementById('primaryNavigation').addEventListener('click', function(event) {
  var link = event.target.closest('a');
  if (!link) return;
  event.preventDefault();
  uiSounds?.playUISound('click'); event.uiSoundHandled = true;
  closeMobileMenu(mobileNav.classList.contains('is-open'));
  scrollToSection(link.getAttribute('href').slice(1));
});

window.addEventListener('scroll', updateActiveNav);
updateActiveNav();

// Fancybox из прежнего портфолио: изображения и видео в одной галерее.
// Подпись читается при открытии, поэтому соответствует текущему RU/EN.
var galleryBound = false;
function bindGallery() {
  if (!window.Fancybox || galleryBound) return;
  galleryBound = true;
  var galleryOptions = {
    // Штатные лупа и крестик; стрелки остаются только у галереи.
    Toolbar: { display: { left: [], middle: [], right: ['toggleZoom', 'close'] } },
    Thumbs: false,
    compact: false,
    backdropClick: 'close',
    contentClick: 'toggleZoom',
    Hash: false,
    placeFocusBack: false,
    // Эти параметры относятся только к просмотрщику артефактов, не к статьям кейсов.
    Html: {
      videoAutoplay: true,
      videoTpl: '<video class="fancybox__html5video artifact-viewer-video" muted autoplay loop playsinline poster="{{poster}}"><source src="{{src}}" type="{{format}}"></video>'
    },
    caption: function(instance, slide) {
      var figure = slide.triggerEl && slide.triggerEl.closest('figure');
      // Текстовая подпись, без интерпретации Markdown-текста как HTML.
      var caption = document.createElement('span');
      caption.textContent = figure?.querySelector('figcaption')?.textContent || '';
      return caption.innerHTML;
    },
    l10n: document.documentElement.lang === 'ru' ? {
      CLOSE: 'Закрыть', NEXT: 'Следующая работа', PREV: 'Предыдущая работа',
      MODAL: 'Просмотр работ', ERROR: 'Не удалось загрузить работу'
    } : { CLOSE: 'Close', NEXT: 'Next work', PREV: 'Previous work', MODAL: 'Work viewer' },
    on: {
      init: function(instance) {
        uiSounds?.playUISound('tap');
        instance.returnScrollY = window.scrollY;
        var caseBody = document.querySelector('#caseDialog .case-modal__body');
        instance.returnCaseScrollTop = caseBody?.scrollTop;
        document.querySelectorAll('video[data-site-preview]').forEach(function(video) { video.pause(); });
        var ru = document.documentElement.lang === 'ru';
        instance.options.l10n = Object.assign({}, instance.options.l10n, {
          CLOSE: ru ? 'Закрыть' : 'Close', NEXT: ru ? 'Следующая работа' : 'Next work',
          PREV: ru ? 'Предыдущая работа' : 'Previous work', MODAL: ru ? 'Просмотр работ' : 'Work viewer'
        });
      },
      close: function() {
        uiSounds?.playUISound('press');
      },
      destroy: function(instance) {
        // Возвращаем фокус без прокрутки: на мобильных закрытие свайпом
        // не должно переносить страницу к началу или к другой миниатюре.
        requestAnimationFrame(function() {
          window.scrollTo({ top: instance.returnScrollY, behavior: 'instant' });
          var caseBody = document.querySelector('#caseDialog[open] .case-modal__body');
          if (caseBody && instance.returnCaseScrollTop != null) caseBody.scrollTop = instance.returnCaseScrollTop;
          var trigger = instance.options.triggerEl;
          if (trigger) trigger.focus({ preventScroll: true });
          document.dispatchEvent(new Event('gallery-viewer-close'));
        });
      }
    }
  };
  Fancybox.bind('[data-fancybox="artifacts"]', galleryOptions);
  // Одиночные фотографии кейсов и about не имеют навигации между слайдами.
  Fancybox.bind('[data-fancybox^="case-image-"], [data-fancybox="about-photo"]', Object.assign({}, galleryOptions, {
    Carousel: { infinite: false, Navigation: false }
  }));
  // На телефоне над видео лежит прозрачный слой (см. .has-html5video в CSS):
  // свайпы по нему листают кадры, а короткий тап играет и ставит на паузу.
  var videoTapStart = null;
  function videoLayer(target) {
    return !!target && !!target.classList && target.classList.contains('fancybox__content') &&
      !!target.parentElement && target.parentElement.classList.contains('has-html5video');
  }
  document.addEventListener('pointerdown', function(event) {
    videoTapStart = videoLayer(event.target) ? { x: event.clientX, y: event.clientY } : null;
  }, true);
  document.addEventListener('pointerup', function(event) {
    var start = videoTapStart;
    videoTapStart = null;
    if (!start || !videoLayer(event.target)) return;
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 8) return;
    var video = event.target.querySelector('video');
    if (!video) return;
    if (video.paused) { video.play().catch(function() {}); uiSounds?.playUISound('select'); }
    else { video.pause(); uiSounds?.playUISound('press'); }
  }, true);
  // Тап по слою не должен срабатывать как клик просмотрщика (зум).
  document.addEventListener('click', function(event) {
    if (!videoLayer(event.target)) return;
    event.preventDefault();
    event.stopPropagation();
  }, true);

  // Стрелки внутри видео сфокусированы на нативном плеере и не листают галерею:
  // забираем их у плеера, чтобы переключение слайдов работало всегда.
  document.addEventListener('keydown', function(event) {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    var target = event.target;
    if (!target || !target.closest || !target.closest('.fancybox__slide video')) return;
    var instance = window.Fancybox && window.Fancybox.getInstance();
    if (!instance || typeof instance.next !== 'function') return;
    event.preventDefault();
    event.stopPropagation();
    if (event.key === 'ArrowRight') instance.next();
    else instance.prev();
  }, true);

  // Кадры одного кейса: просмотрщик ограничен его медиа. Видео открывается
  // с управлением; автоплей решает cases.js по наличию звуковой дорожки.
  Fancybox.bind('[data-fancybox^="case-gallery-"]', Object.assign({}, galleryOptions, {
    Html: {
      videoAutoplay: false,
      videoTpl: '<video class="fancybox__html5video" playsinline controls preload="metadata"><source src="{{src}}" type="{{format}}"></video>'
    },
    on: Object.assign({}, galleryOptions.on, {
      // Ушли с кадра — ролик останавливаем, иначе он продолжает играть в фоне.
      // Новый кадр с видео запускает cases.js по тому же правилу, что и первый.
      change: function(instance) {
        instance.container.querySelectorAll('.fancybox__slide:not(.is-selected) video').forEach(function(video) {
          video.pause();
        });
        if (window.applyVideoAutoplay) window.applyVideoAutoplay();
      }
    })
  }));
}

// Окно статуса «Ищу работу»: small-версия семейства десктопных модалок
// (large — окно кейса) и компактный bottom sheet на телефоне. Поведение то же,
// что у модалки кейса: show() без затемнения и блокировки скролла на десктопе,
// overlay-in/out, крестик, закрытие по фону/Escape; на телефоне — полоска
// свайпа, WAAPI-физика, блокировка страницы и заморозка шапки.
(function () {
  var dialog = document.getElementById('statusDialog');
  var trigger = document.querySelector('.hero-status');
  if (!dialog || !trigger) return;
  var shell = dialog.querySelector('.status-modal__shell');
  var scrim = dialog.querySelector('.status-modal__scrim');
  var panel = dialog.querySelector('.status-modal__panel');
  var content = dialog.querySelector('.status-modal__content');
  var closeButton = dialog.querySelector('.status-modal__close');
  var title = dialog.querySelector('.status-modal__title');
  var mobileQuery = window.matchMedia('(max-width: 767px)');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';
  var OPEN_MS = 460, SETTLE_MS = 420, CLOSE_MS = 320, DISMISS_VELOCITY = 0.5, SCRIM_MS = 280;
  var motion = { enter: null, settle: null, close: null, scrim: null, timer: null };
  var closing = false, gesture = null, lock = null;

  // Кликабельна вся строка статуса (точка, текст, иконка): role=button и
  // aria-атрибуты вешаем на .hero-status, иконка внутри остаётся декоративной.
  trigger.setAttribute('role', 'button');
  trigger.setAttribute('tabindex', '0');
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.setAttribute('aria-controls', 'statusDialog');
  trigger.setAttribute('aria-expanded', 'false');

  function cancelMotion() {
    if (motion.timer) { clearTimeout(motion.timer); motion.timer = 0; }
    [motion.enter, motion.settle, motion.close, motion.scrim].forEach(function (animation) {
      if (!animation) return;
      animation.onfinish = null;
      try { animation.cancel(); } catch (error) {}
    });
    motion = { enter: null, settle: null, close: null, scrim: null, timer: null };
  }
  function resetMotion() {
    cancelMotion();
    closing = false;
    dialog.classList.remove('is-closing');
  }
  function readY() {
    var value = getComputedStyle(shell).transform;
    if (!value || value === 'none') return 0;
    try { return new DOMMatrixReadOnly(value).m42 || 0; } catch (error) { return 0; }
  }
  function readScrim() {
    var value = parseFloat(getComputedStyle(scrim).opacity);
    return Number.isFinite(value) ? value : 1;
  }
  function lockPage() {
    if (lock) return;
    var background = [document.querySelector('header'), document.querySelector('main')];
    lock = { scroll: window.scrollY, background: background, inert: new Map() };
    lock.background.forEach(function (node) {
      lock.inert.set(node, node.inert);
      node.inert = true;
    });
    document.body.style.setProperty('--case-page-offset', -lock.scroll + 'px');
    document.documentElement.classList.add('case-sheet-open');
    document.body.classList.add('case-sheet-open');
    document.dispatchEvent(new CustomEvent('casesheetchange', { detail: { open: true } }));
  }
  function unlockPage() {
    if (!lock) return;
    var state = lock;
    lock = null;
    document.documentElement.classList.remove('case-sheet-open');
    document.body.classList.remove('case-sheet-open');
    document.body.style.removeProperty('--case-page-offset');
    state.background.forEach(function (node) { node.inert = state.inert.get(node); });
    window.scrollTo({ top: state.scroll, behavior: 'instant' });
    document.dispatchEvent(new CustomEvent('casesheetchange', { detail: { open: false } }));
  }

  function playEnter() {
    if (reduced.matches || !mobileQuery.matches || typeof shell.animate !== 'function') return;
    cancelMotion();
    shell.style.removeProperty('transform');
    scrim.style.removeProperty('opacity');
    // translateY(100%) — от собственной высоты шита: не зависит от замера
    // getBoundingClientRect на iOS Safari (где он мог вернуть высоту экрана).
    var enter = shell.animate(
      [{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }],
      { duration: OPEN_MS, easing: EASE }
    );
    var fade = scrim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: SCRIM_MS, easing: 'ease-out' });
    motion.enter = enter;
    motion.scrim = fade;
    enter.onfinish = function () { if (motion.enter === enter) motion.enter = null; };
    fade.onfinish = function () { if (motion.scrim === fade) motion.scrim = null; };
  }
  function catchSheetMotion() {
    var moving = motion.enter || motion.settle || motion.close || motion.scrim;
    if (!moving) return null;
    var y = readY(), opacity = readScrim();
    cancelMotion();
    closing = false;
    dialog.classList.remove('is-closing');
    shell.style.transform = 'translateY(' + y + 'px)';
    scrim.style.opacity = String(opacity);
    return y;
  }
  function settleSheet(fromY) {
    cancelMotion();
    closing = false;
    dialog.classList.remove('is-closing');
    var height = shell.getBoundingClientRect().height || 1;
    var opacity = Math.max(0, Math.min(1, 1 - Math.max(0, fromY) / height));
    shell.style.transform = 'translateY(' + fromY + 'px)';
    scrim.style.opacity = String(opacity);
    var settle = shell.animate(
      [{ transform: 'translateY(' + fromY + 'px)' }, { transform: 'translateY(0)' }],
      { duration: SETTLE_MS, easing: EASE, fill: 'both' }
    );
    var fade = scrim.animate(
      [{ opacity: opacity }, { opacity: 1 }],
      { duration: Math.min(CLOSE_MS, 260), easing: 'ease-out', fill: 'both' }
    );
    motion.settle = settle;
    motion.scrim = fade;
    settle.onfinish = function () {
      if (motion.settle !== settle) return;
      motion.settle = null;
      motion.scrim = null;
      settle.cancel();
      fade.cancel();
      shell.style.removeProperty('transform');
      scrim.style.removeProperty('opacity');
    };
  }
  function finishMobileClose(close, fade) {
    if (motion.close !== close) return;
    if (motion.timer) clearTimeout(motion.timer);
    motion = { enter: null, settle: null, close: null, scrim: null, timer: null };
    close.cancel();
    fade.cancel();
    closing = false;
    dialog.classList.remove('is-closing');
    shell.style.removeProperty('transform');
    // До асинхронного close-события держим затемнение прозрачным, чтобы не мигало.
    scrim.style.opacity = '0';
    if (dialog.open) dialog.close();
  }
  function openStatusDialog() {
    if (dialog.open || !title || !title.textContent.trim()) return;
    resetMotion();
    if (mobileQuery.matches) lockPage();
    // Как у модалки кейса: show(), а не showModal(). На десктопе страница
    // не затемняется и скролл не блокируется; на мобильном лист блокирует
    // страницу сам (lockPage + инертный фон + ловушка Tab ниже).
    dialog.show();
    trigger.setAttribute('aria-expanded', 'true');
    var initial = mobileQuery.matches
      ? dialog.querySelector('.status-modal__cta')
      : closeButton;
    if (initial) initial.focus({ preventScroll: true });
    playEnter();
  }
  function closeStatusDialog() {
    if (!dialog.open || closing) return;
    if (reduced.matches) { dialog.close(); return; }
    if (mobileQuery.matches && typeof shell.animate !== 'function') { dialog.close(); return; }
    closing = true;
    dialog.classList.add('is-closing');
    if (mobileQuery.matches) {
      var fromY = Math.max(0, readY());
      var fromScrim = readScrim();
      var height = shell.getBoundingClientRect().height || 1;
      cancelMotion();
      shell.style.transform = 'translateY(' + fromY + 'px)';
      scrim.style.opacity = String(fromScrim);
      var duration = fromY <= 0
        ? CLOSE_MS
        : Math.max(180, Math.min(CLOSE_MS, CLOSE_MS - (fromY / height) * 120));
      var close = shell.animate(
        [{ transform: 'translateY(' + fromY + 'px)' }, { transform: 'translateY(' + height + 'px)' }],
        { duration: duration, easing: EASE, fill: 'both' }
      );
      var fade = scrim.animate(
        [{ opacity: fromScrim }, { opacity: 0 }],
        { duration: Math.min(duration, SCRIM_MS), easing: 'ease-out', fill: 'both' }
      );
      motion.close = close;
      motion.scrim = fade;
      var finish = function () { finishMobileClose(close, fade); };
      close.onfinish = finish;
      motion.timer = setTimeout(finish, 700);
    } else {
      // Десктоп: CSS-анимация overlay-out на оболочке, как у модалки кейса.
      var finished = false;
      var done = function () {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        shell.removeEventListener('animationend', onEnd);
        dialog.classList.remove('is-closing');
        closing = false;
        if (dialog.open) dialog.close();
      };
      var onEnd = function (event) { if (event.target === shell) done(); };
      shell.addEventListener('animationend', onEnd);
      var timer = setTimeout(done, 700);
    }
  }

  // Свайп вниз на телефоне — та же физика, что у bottom sheet кейса: тянется
  // за пальцем, закрывается по флику (> 0.5 px/ms) или порогу max(96px, 28%),
  // возвращается с iOS-кривой, ловится в середине анимации.
  function resetGesture() { gesture = null; }
  function sheetVelocity(samples, now) {
    if (!samples || samples.length < 2) return 0;
    var last = samples[samples.length - 1];
    if (now - last.t > 110) return 0;
    var first = samples[0];
    for (var i = samples.length - 2; i >= 0; i--) {
      if (last.t - samples[i].t >= 60) { first = samples[i]; break; }
    }
    var dt = last.t - first.t;
    return dt > 0 ? (last.y - first.y) / dt : 0;
  }
  function startGesture(event) {
    resetGesture();
    if (!mobileQuery.matches || !dialog.open || event.touches.length !== 1) return;
    var fromHandle = !!event.target.closest('.case-modal__handle');
    if (!fromHandle && content.scrollTop > 1) return;
    if (event.target.closest('a, button')) return;
    var touch = event.touches[0];
    var caught = catchSheetMotion();
    var base = caught === null ? 0 : caught;
    gesture = {
      id: touch.identifier, x: touch.clientX, y: touch.clientY,
      base: base, offset: base, fromHandle: fromHandle,
      dragging: caught !== null,
      samples: [{ y: touch.clientY, t: performance.now() }],
      height: shell.getBoundingClientRect().height || 1
    };
  }
  function moveGesture(event) {
    if (!gesture) return;
    var touch = null;
    for (var i = 0; i < event.touches.length; i++) {
      if (event.touches[i].identifier === gesture.id) touch = event.touches[i];
    }
    if (!touch || event.touches.length !== 1) { endGesture(null); return; }
    var dy = touch.clientY - gesture.y;
    var dx = Math.abs(touch.clientX - gesture.x);
    if (!gesture.dragging) {
      if (!gesture.fromHandle) {
        if (content.scrollTop > 1) { resetGesture(); return; }
        var canRubber = content.scrollHeight <= content.clientHeight + 1;
        if (dy < -8 && !canRubber) { resetGesture(); return; }
        if (dx > Math.max(10, Math.abs(dy))) { resetGesture(); return; }
        if (dy < 8 && dy > -8) return;
      } else if (Math.abs(dy) < 2 && dx < 2) return;
      gesture.dragging = true;
    }
    if (!event.cancelable) { endGesture(null); return; }
    event.preventDefault();
    var raw = gesture.base + dy;
    if (raw < 0) raw = -Math.min(44, -raw * 0.35);
    else if (raw > gesture.height) raw = gesture.height + (raw - gesture.height) * 0.2;
    gesture.offset = raw;
    shell.style.transform = 'translateY(' + raw + 'px)';
    scrim.style.opacity = String(Math.max(0, Math.min(1, 1 - Math.max(0, raw) / gesture.height)));
    var now = performance.now();
    gesture.samples.push({ y: touch.clientY, t: now });
    while (gesture.samples.length > 2 && now - gesture.samples[0].t > 140) gesture.samples.shift();
  }
  function endGesture(event) {
    var g = gesture;
    if (!g) return;
    gesture = null;
    if (!g.dragging) return;
    if (event && event.cancelable) event.preventDefault();
    var velocity = sheetVelocity(g.samples, performance.now());
    var height = g.height || shell.getBoundingClientRect().height || 1;
    var threshold = Math.max(96, height * 0.28);
    var offset = g.offset;
    var dismiss = offset > 0 && (velocity > DISMISS_VELOCITY || (offset >= threshold && velocity > -0.05));
    if (dismiss) closeStatusDialog();
    else settleSheet(offset);
  }

  trigger.addEventListener('click', openStatusDialog);
  trigger.addEventListener('keydown', function (event) {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    openStatusDialog();
  });
  if (closeButton) closeButton.addEventListener('click', closeStatusDialog);
  document.addEventListener('keydown', function (event) {
    if (!dialog.open) return;
    if (event.key === 'Escape') {
      if (event.defaultPrevented) return;
      event.preventDefault();
      closeStatusDialog();
      return;
    }
    // На мобильном листе, как у листа кейса, Tab не выходит за пределы окна.
    if (event.key !== 'Tab' || !mobileQuery.matches) return;
    var controls = [].slice.call(dialog.querySelectorAll('a[href], button, video[controls], input, [tabindex="0"]'))
      .filter(function (node) { return !node.disabled && node.getClientRects().length; });
    var first = controls[0], last = controls[controls.length - 1];
    if (!first) return;
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });
  dialog.addEventListener('click', function (event) {
    if (event.target === dialog || event.target === scrim) { closeStatusDialog(); return; }
    var link = event.target.closest && event.target.closest('#statusCta');
    if (link && link.getAttribute('href') === '#') {
      // Заглушка CTA: href="#" — закрываем окно и уходим наверх.
      event.preventDefault();
      event.stopPropagation();
      closeStatusDialog();
      window.scrollTo({ top: 0, behavior: reduced.matches ? 'auto' : 'smooth' });
    }
  });
  shell.addEventListener('touchstart', startGesture, { passive: true });
  shell.addEventListener('touchmove', moveGesture, { passive: false });
  shell.addEventListener('touchend', endGesture, { passive: false });
  shell.addEventListener('touchcancel', endGesture, { passive: false });
  dialog.addEventListener('close', function () {
    resetMotion();
    resetGesture();
    unlockPage();
    shell.style.removeProperty('transform');
    scrim.style.removeProperty('opacity');
    content.scrollTop = 0;
    trigger.setAttribute('aria-expanded', 'false');
    trigger.focus({ preventScroll: true });
  });
})();

// Индикатор статуса — «Soft Radar» из OpenCode
// (packages/ui/src/components/spinner-radar.ts): сетка 5×5 со скрытыми
// углами (21 точка 2×2px с шагом 3), голова идёт по часовой стрелке по
// каждому кольцу, центр горит постоянно, за головой остаётся хвост.
(function () {
  var row = document.querySelector('.hero-status');
  var anchor = row && row.querySelector('#heroStatus');
  if (!row || !anchor) return;
  var matrix = document.createElement('span');
  matrix.className = 'status-matrix';
  matrix.setAttribute('aria-hidden', 'true');

  var span = 5;
  var loop = 1800;
  var dim = 0.2;
  // Кривая затухания хвоста из OpenCode: ease-in-out на 48% цикла.
  var fade = [1, 0.987, 0.934, 0.812, 0.599, 0.384, 0.238, 0.143, 0.081, 0.041, 0.017, 0.004, 0];
  var trail = fade.map(function (level, i) { return [i * 4, 0.85 * level]; });
  trail.push([100, 0]);
  function frac(v) { return v - Math.floor(v); }
  function levelAt(stops, percent) {
    var next = -1;
    for (var i = 0; i < stops.length; i++) if (stops[i][0] >= percent) { next = i; break; }
    if (next <= 0) return stops[0] ? stops[0][1] : 0;
    var p0 = stops[next - 1][0], l0 = stops[next - 1][1];
    var p1 = stops[next][0], l1 = stops[next][1];
    return l0 + ((l1 - l0) * (percent - p0)) / (p1 - p0 || 1);
  }
  function headStops(behind, ahead) {
    var edge = 1.5;
    var off = ahead / 2 + edge;
    var on = 100 - behind / 2;
    var stops = [[0, 1], [ahead / 2, 1], [off, levelAt(trail, off)]];
    for (var i = 0; i < trail.length; i++) {
      var p = trail[i][0];
      if (p > off && p < 100 && p < on - edge) stops.push(trail[i]);
    }
    stops.push([on - edge, 0], [on, 1], [100, 1]);
    return stops;
  }
  function ringOf(c) { return Math.max(Math.abs(c.gx), Math.abs(c.gy)); }
  var placed = [];
  var corners = [];
  for (var index = 0; index < span * span; index++) {
    var cell = { gx: (index % span) - (span - 1) / 2, gy: Math.floor(index / span) - (span - 1) / 2 };
    // Углы 5×5 скрыты — силуэт ближе к пиксельной окружности (21 точка).
    if (Math.abs(cell.gx) === 2 && Math.abs(cell.gy) === 2) { corners.push(index); continue; }
    placed.push({ cell: cell, index: index, at: frac(Math.atan2(cell.gx, -cell.gy) / (2 * Math.PI)), steady: cell.gx === 0 && cell.gy === 0 });
  }
  var keys = placed.map(function (dot) {
    if (dot.steady) return '';
    var others = placed.filter(function (other) {
      return other !== dot && !other.steady && ringOf(other.cell) === ringOf(dot.cell);
    });
    var behind = Math.min.apply(null, others.map(function (other) { return frac(dot.at - other.at); }));
    var ahead = Math.min.apply(null, others.map(function (other) { return frac(other.at - dot.at); }));
    return behind.toFixed(4) + ' ' + ahead.toFixed(4);
  });
  var unique = keys.filter(function (key, i) { return key !== '' && keys.indexOf(key) === i; });
  var curves = unique.map(function (key) {
    var parts = key.split(' ');
    return headStops(Number(parts[0]), Number(parts[1]));
  });
  var nodes = [];
  for (var n = 0; n < span * span; n++) {
    var node = document.createElement('i');
    if (corners.indexOf(n) !== -1) node.className = 'is-gap';
    nodes.push(node);
    matrix.appendChild(node);
  }
  var dots = placed.map(function (dot, i) {
    var curve = dot.steady ? -1 : unique.indexOf(keys[i]);
    var node = nodes[dot.index];
    if (dot.steady) node.className = 'is-steady';
    return { node: node, at: dot.at, steady: dot.steady, curve: curve };
  });
  row.insertBefore(matrix, anchor);

  function paint(phase) {
    for (var i = 0; i < dots.length; i++) {
      var dot = dots[i];
      var level = dot.steady ? trail[0][1] : levelAt(curves[dot.curve], frac(phase - dot.at) * 100);
      dot.node.style.opacity = String(Math.round((dim + (1 - dim) * level) * 1000) / 1000);
    }
  }
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    paint(0);
    return;
  }
  var start = performance.now();
  (function tick(now) {
    paint((((now - start) % loop) / loop + 1) % 1);
    requestAnimationFrame(tick);
  })(start);
})();

// Пока открыт мобильный bottom sheet, не даём фону прокручиваться пальцем
// (особенно важно в iOS Safari, где body не фиксируется). Внутри статьи и
// статусного окна прокрутка остаётся родной; Fancybox не трогаем.
document.addEventListener('touchmove', function(event) {
  if (!document.documentElement.classList.contains('case-sheet-open')) return;
  if (document.querySelector('.fancybox__container')) return;
  var target = event.target;
  if (target && target.closest && target.closest('.case-modal__body, .status-modal__content')) return;
  if (event.cancelable) event.preventDefault();
}, { passive: false });

// Статические кнопки шапки и возврата наверх.
document.querySelector('.fixed-nav .logo').addEventListener('click', scrollToTop);
document.getElementById('backToTop').addEventListener('click', scrollToTop);
document.getElementById('themeBtn').addEventListener('click', function(event) {
  uiSounds?.playUISound('toggle'); event.uiSoundHandled = true;
  toggleTheme();
});
document.querySelectorAll('.lang-btn').forEach(function(button) {
  button.addEventListener('click', function(event) {
    if (document.documentElement.lang !== button.dataset.lang) uiSounds?.playUISound('select');
    event.uiSoundHandled = true;
    setLang(button.dataset.lang);
  });
});

// Загрузка просмотрщика не блокирует Markdown и основные элементы сайта.
document.addEventListener('load', function(event) {
  if (event.target.id === 'galleryLibrary') bindGallery();
}, true);
bindGallery();


// Только mailto-ссылки: копируем адрес без темы письма и других параметров.
var toastLabels = {
  'Скопировано': { ru: 'Скопировано в буфер обмена', en: 'Copied to clipboard' },
  'Ошибка копирования': { ru: 'Не удалось скопировать адрес', en: 'Could not copy the email address' },
  'Не удалось': { ru: 'Не удалось выполнить действие', en: 'Could not complete the action' }
};
var toastKey = null, toastTimer, toastHideTimer;
function updateToastLabel() {
  if (!toastKey) return;
  var value = toastLabels[toastKey];
  document.querySelector('#siteToast .toast__message').textContent = value[document.documentElement.lang === 'en' ? 'en' : 'ru'];
}
function configureToast(values) {
  Object.keys(toastLabels).forEach(function(key) { if (values[key]) toastLabels[key] = values[key]; });
  updateToastLabel();
}
function resetToastOffset(toast) {
  toast.style.setProperty('--toast-dx', '0px');
  toast.style.setProperty('--toast-dy', '0px');
}
function hideToast() {
  var toast = document.getElementById('siteToast');
  clearTimeout(toastTimer); clearTimeout(toastHideTimer);
  toast.classList.remove('is-visible', 'is-dragging', 'is-swipe-out');
  resetToastOffset(toast);
  toastHideTimer = setTimeout(function() { toast.hidden = true; }, 180);
}
function scheduleToastHide() {
  var toast = document.getElementById('siteToast');
  clearTimeout(toastTimer);
  var duration = parseFloat(getComputedStyle(toast).getPropertyValue('--toast-display-duration')) || 3000;
  toastTimer = setTimeout(hideToast, duration);
}
function showToast(failed, key) {
  var toast = document.getElementById('siteToast');
  clearTimeout(toastTimer); clearTimeout(toastHideTimer);
  toastKey = key || (failed ? 'Ошибка копирования' : 'Скопировано');
  toast.dataset.kind = failed ? 'error' : 'success';
  toast.querySelector('.icon').className = 'icon ' + (failed ? 'icon--close' : 'icon--check');
  updateToastLabel();
  toast.classList.remove('is-dragging', 'is-swipe-out');
  resetToastOffset(toast);
  toast.hidden = false;
  toast.getBoundingClientRect();
  toast.classList.add('is-visible');
  scheduleToastHide();
}
function dismissToast(dx, dy) {
  var toast = document.getElementById('siteToast');
  clearTimeout(toastTimer); clearTimeout(toastHideTimer);
  toast.classList.remove('is-dragging');
  toast.classList.add('is-visible', 'is-swipe-out');
  toast.style.setProperty('--toast-dx', (dx * 3) + 'px');
  toast.style.setProperty('--toast-dy', (dy * 3) + 'px');
  toastHideTimer = setTimeout(function() {
    toast.hidden = true;
    toast.classList.remove('is-visible', 'is-swipe-out');
    resetToastOffset(toast);
  }, 180);
}
(function initToastGestures() {
  var toast = document.getElementById('siteToast');
  if (!toast) return;
  var drag = null;
  var axisLock = 8;
  var dismissAt = 32;
  toast.addEventListener('pointerdown', function(event) {
    if (toast.hidden || event.button !== 0) return;
    event.stopPropagation();
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, axis: null };
    clearTimeout(toastTimer); clearTimeout(toastHideTimer);
    toast.classList.remove('is-swipe-out');
    toast.classList.add('is-dragging');
    try { toast.setPointerCapture(event.pointerId); } catch (error) {}
  });
  toast.addEventListener('pointermove', function(event) {
    if (!drag || event.pointerId !== drag.id) return;
    event.preventDefault();
    var dx = event.clientX - drag.x;
    var dy = event.clientY - drag.y;
    if (!drag.axis && Math.max(Math.abs(dx), Math.abs(dy)) > axisLock) {
      drag.axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
    }
    if (drag.axis === 'x') {
      toast.style.setProperty('--toast-dx', dx + 'px');
      toast.style.setProperty('--toast-dy', '0px');
    } else if (drag.axis === 'y') {
      toast.style.setProperty('--toast-dx', '0px');
      toast.style.setProperty('--toast-dy', dy + 'px');
    }
  });
  toast.addEventListener('pointerup', function(event) {
    if (!drag || event.pointerId !== drag.id) return;
    var dx = event.clientX - drag.x;
    var dy = event.clientY - drag.y;
    var axis = drag.axis;
    var distance = axis === 'x' ? Math.abs(dx) : axis === 'y' ? Math.abs(dy) : 0;
    drag = null;
    toast.classList.remove('is-dragging');
    try { toast.releasePointerCapture(event.pointerId); } catch (error) {}
    event.stopPropagation();
    if (axis && distance > dismissAt) {
      dismissToast(axis === 'x' ? dx : 0, axis === 'y' ? dy : 0);
    } else if (distance < 4) {
      hideToast();
    } else {
      resetToastOffset(toast);
      scheduleToastHide();
    }
  });
  toast.addEventListener('pointercancel', function() {
    if (!drag) return;
    drag = null;
    toast.classList.remove('is-dragging');
    resetToastOffset(toast);
    scheduleToastHide();
  });
  toast.addEventListener('click', function(event) {
    event.stopPropagation();
  });
})();
async function copyEmail(address) {
  try {
    if (!navigator.clipboard) throw new Error('Clipboard API unavailable');
    await navigator.clipboard.writeText(address);
  } catch (error) {
    // Резерв для браузеров без Clipboard API или без разрешения на него.
    var field = document.createElement('textarea');
    var focused = document.activeElement;
    field.value = address; field.readOnly = true;
    field.style.cssText = 'position:fixed;left:-9999px;top:0;';
    document.body.append(field); field.select();
    var copied = false;
    try { copied = document.execCommand('copy'); }
    finally { field.remove(); if (focused?.isConnected) focused.focus({ preventScroll: true }); }
    if (!copied) throw error;
  }
}
document.addEventListener('click', async function(event) {
  var anchor = event.target.closest('a[href]');
  if (!anchor || !/^mailto:/i.test(anchor.getAttribute('href'))) return;
  event.preventDefault();
  try {
    var address = decodeURIComponent(anchor.getAttribute('href').replace(/^mailto:/i, '').split('?')[0]);
    if (!address) throw new Error('Empty email');
    await copyEmail(address);
    uiSounds?.playUISound('click');
    showToast(false);
  } catch (error) { showToast(true); }
});
document.addEventListener('languagechange', updateToastLabel);

// Обычные ссылки, в том числе созданные из Markdown, почта и просмотрщик медиа.
// Специальные действия (карточки кейсов, кнопки) озвучиваются в собственных
// обработчиках, чтобы на один клик был один звук.
document.addEventListener('click', function(event) {
  var anchor = event.target.closest('a[href]');
  if (!anchor || event.fromMediaViewer || event.uiSoundHandled || event.defaultPrevented ||
      anchor.matches('[data-open-case], [aria-disabled="true"]') ||
      anchor.closest('.fancybox__container')) return;
  // У трёх кнопок первого экрана свои звуки (js/action-sounds.js).
  var action = anchor.matches('#telegramCTA') ? 'landed'
    : anchor.matches('#cvCTA') ? 'till'
    : anchor.matches('#presentationCTA') ? 'perk'
    : null;
  if (action) {
    window.actionSounds?.play(action);
    event.uiSoundHandled = true;
    return;
  }
  var primary = anchor.matches('#headerContactCTA, #headerCvCTA, .work-item__frame, .work-title, [data-fancybox]');
  uiSounds?.playUISound(primary ? 'tap' : 'click');
  event.uiSoundHandled = true;
});

// CTA появляются, когда hero полностью прошёл под верхней границей окна.
var headerActions = document.getElementById('headerActions');
var headerHero = document.getElementById('hero');
var navLogoPhoto = document.querySelector('.fixed-nav .logo');
var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
var headerActionsVisible = false;
var headerActionsTimer = 0;
var headerActionsAnimations = [];
function stopHeaderActionsAnimation() {
  clearTimeout(headerActionsTimer); headerActionsTimer = 0;
  headerActionsAnimations.forEach(function(animation) { animation.cancel(); });
  headerActionsAnimations = [];
}
function animateHeaderActions(direction) {
  var buttons = [].slice.call(headerActions.querySelectorAll('.btn'));
  buttons.forEach(function(button, index) {
    var from = direction === 'in'
      ? { opacity: 0, transform: 'translateX(12px)' }
      : { opacity: 1, transform: 'translateX(0)' };
    var to = direction === 'in'
      ? { opacity: 1, transform: 'translateX(0)' }
      : { opacity: 0, transform: 'translateX(12px)' };
    headerActionsAnimations.push(button.animate([from, to], {
      duration: 220,
      delay: index * 45,
      easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)',
      fill: 'both'
    }));
  });
}
function showHeaderActions() {
  stopHeaderActionsAnimation();
  headerActions.hidden = false;
  headerActionsVisible = true;
  if (!reducedMotion.matches) animateHeaderActions('in');
}
function hideHeaderActions() {
  if (headerActions.hidden) { headerActionsVisible = false; return; }
  stopHeaderActionsAnimation();
  headerActionsVisible = false;
  if (reducedMotion.matches) { headerActions.hidden = true; return; }
  animateHeaderActions('out');
  headerActionsTimer = setTimeout(function() {
    headerActions.hidden = true;
    headerActionsAnimations.forEach(function(animation) { animation.cancel(); });
    headerActionsAnimations = [];
    headerActionsTimer = 0;
  }, 300);
}
function updateHeaderActions() {
  if (caseSheetIsOpen()) return;
  var visible = !headerHero.hasAttribute('data-cms-pending') && window.matchMedia('(max-width: 1024px)').matches && headerHero.getBoundingClientRect().bottom <= 0;
  if (visible === headerActionsVisible) return;
  if (visible) showHeaderActions();
  else hideHeaderActions();
}
// На десктопе фото у логотипа появляется, когда hero полностью ушёл вверх;
// на мобильных и планшетах (≤1024px) оно видно постоянно (через CSS).
function updateNavPhoto() {
  if (!navLogoPhoto) return;
  var mobile = window.matchMedia('(max-width: 1024px)').matches;
  var visible = mobile || headerHero.getBoundingClientRect().bottom <= 0;
  navLogoPhoto.classList.toggle('is-photo-visible', visible);
}
// Три состояния плавающей шапки: нулевое (без стекла), первое (стекло)
// и второе (стекло + CTA). Пока меню раскрыто, состояние не трогаем.
var siteHeader = document.querySelector('.site-header');
var headerSpacer = null;
if (siteHeader) {
  headerSpacer = document.createElement('div');
  headerSpacer.className = 'site-header-spacer';
  siteHeader.parentNode.insertBefore(headerSpacer, siteHeader);
}
// Вторая шапка появляется через 120px прокрутки.
var HEADER_PIN_AT = 120;
// Высота закрытой шапки (40px на мобильных) и порог её исчезновения.
var HEADER_HEIGHT = (siteHeader && siteHeader.offsetHeight) || 40;
var HEADER_FADE_AT = HEADER_HEIGHT;
var headerFadeTimer = 0;
function updateHeaderState() {
  if (!siteHeader || !headerSpacer) return;
  if (caseSheetIsOpen()) return;
  if (!window.matchMedia('(max-width: 1024px)').matches) {
    clearTimeout(headerFadeTimer); headerFadeTimer = 0;
    siteHeader.classList.remove('is-pinned', 'is-fading-out');
    headerSpacer.classList.remove('is-active');
    return;
  }
  if (siteHeader.querySelector('.fixed-nav.is-open')) {
    clearTimeout(headerFadeTimer); headerFadeTimer = 0;
    siteHeader.classList.remove('is-fading-out');
    // Меню нулевой шапки живёт в потоке. Как только оно полностью ушло
    // вверх за экран, закрываем его, чтобы шапка закрепилась и дальше
    // работали обычные первое и второе состояния. Высоту меню убираем из
    // потока — компенсируем прокрутку, чтобы контент не прыгнул вверх.
    var expandedHeight = siteHeader.getBoundingClientRect().height;
    if (!siteHeader.classList.contains('is-pinned') &&
        siteHeader.getBoundingClientRect().bottom <= 0) {
      // Меню уже за экраном: сворачиваем его без анимации высоты, чтобы
      // закреплённая шапка сразу получила обычные 40px, а не ехала вниз
      // раскрытой. Плавное появление — обычная animation: header-drop.
      var mobileMenu = mobileNav.querySelector('nav');
      siteHeader.style.transition = 'none';
      if (mobileMenu) mobileMenu.style.transition = 'none';
      mobileNav.classList.remove('is-open');
      menuToggle.setAttribute('aria-expanded', 'false');
      headerSpacer.classList.add('is-active');
      siteHeader.classList.add('is-pinned');
      var compensated = window.scrollY - (expandedHeight - HEADER_HEIGHT);
      window.scrollTo({ top: Math.max(HEADER_FADE_AT + 1, compensated), behavior: 'instant' });
      void siteHeader.offsetWidth;
      requestAnimationFrame(function() {
        siteHeader.style.removeProperty('transition');
        if (mobileMenu) mobileMenu.style.removeProperty('transition');
      });
      updateHeaderActions();
    }
    return;
  }
  var pinned = window.scrollY > HEADER_PIN_AT;
  if (pinned) {
    clearTimeout(headerFadeTimer); headerFadeTimer = 0;
    siteHeader.classList.remove('is-fading-out');
    if (!siteHeader.classList.contains('is-pinned')) {
      headerSpacer.classList.add('is-active');
      siteHeader.classList.add('is-pinned');
    }
    return;
  }
  if (window.scrollY > HEADER_FADE_AT) return;
  if (reducedMotion.matches) {
    siteHeader.classList.remove('is-pinned', 'is-fading-out');
    headerSpacer.classList.remove('is-active');
    return;
  }
  if (!siteHeader.classList.contains('is-pinned') || siteHeader.classList.contains('is-fading-out')) return;
  siteHeader.classList.add('is-fading-out');
  headerFadeTimer = setTimeout(function() {
    headerFadeTimer = 0;
    if (window.scrollY > HEADER_FADE_AT) {
      siteHeader.classList.remove('is-fading-out');
      return;
    }
    siteHeader.classList.remove('is-pinned', 'is-fading-out');
    headerSpacer.classList.remove('is-active');
  }, 200);
}

var headerFrame = 0;
window.addEventListener('scroll', function() {
  if (!headerFrame) headerFrame = requestAnimationFrame(function() {
    headerFrame = 0;
    updateHeaderActions();
    updateHeaderState();
    updateNavPhoto();
  });
}, { passive: true });
window.addEventListener('resize', function() {
  updateHeaderActions();
  updateHeaderState();
  updateNavPhoto();
});
// Замок body у мобильного окна кейса временно сбрасывает scrollY в 0.
// Замораживаем шапку и CTA под затемнением, а после возврата скролла
// восстанавливаем состояние без повторного выезда/затухания навигации.
document.addEventListener('casesheetchange', function(event) {
  if (event.detail && event.detail.open) {
    clearTimeout(headerFadeTimer); headerFadeTimer = 0;
    if (siteHeader) siteHeader.classList.remove('is-fading-out');
    if (headerActions) {
      if (!headerActions.hidden && !headerActionsVisible) {
        stopHeaderActionsAnimation();
        headerActions.hidden = true;
      } else {
        stopHeaderActionsAnimation();
        if (headerActionsVisible) headerActions.hidden = false;
      }
    }
    return;
  }
  updateActiveNav();
  updateHeaderActions();
  updateHeaderState();
});
new ResizeObserver(function() {
  updateHeaderActions();
  updateNavPhoto();
}).observe(headerHero);
updateHeaderActions();
updateHeaderState();
updateNavPhoto();

// Световая точка на обводке outline-кнопок следует за курсором.
document.addEventListener('pointermove', function (event) {
  if (!event.target.closest) return;
  var menu = event.target.closest('.context-menu');
  if (menu) {
    var menuRect = menu.getBoundingClientRect();
    menu.style.setProperty('--menu-glow-x', (event.clientX - menuRect.left) + 'px');
    menu.style.setProperty('--menu-glow-y', (event.clientY - menuRect.top) + 'px');
    return;
  }
  var button = event.target.closest('.btn--outline, .btn.back-to-top');
  if (!button) return;
  var rect = button.getBoundingClientRect();
  button.style.setProperty('--btn-glow-x', (event.clientX - rect.left) + 'px');
  button.style.setProperty('--btn-glow-y', (event.clientY - rect.top) + 'px');
}, { passive: true });

// Кастомное контекстное меню: только на устройствах с курсором.
// Меню живёт в top layer через popover, поэтому видно поверх модалок.
(function () {
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  var menu = document.createElement('div');
  menu.className = 'context-menu';
  menu.setAttribute('role', 'menu');
  menu.tabIndex = -1;
  var supportsPopover = typeof menu.showPopover === 'function';
  if (supportsPopover) menu.setAttribute('popover', 'manual');
  else menu.hidden = true;
  // Оболочка с рамкой и свечением не скроллится: свечение на границе
  // обрезалось бы overflow. Прокрутка живёт во внутреннем слое.
  var menuScroll = document.createElement('div');
  menuScroll.className = 'context-menu__scroll';
  menuScroll.setAttribute('role', 'presentation');
  menu.append(menuScroll);
  document.body.append(menu);

  var menuOpen = false;
  var lastFocus = null;
  var indicator = null;
  var TEXT_TARGETS = 'p, h1, h2, h3, h4, h5, h6, li, dt, dd, figcaption, blockquote, td, th, pre, code, label, .section-label, .work-year, .work-tag, .work-caption, .work-description, .archive-detail, .about-value, .footer-meta, .footer-note, .experience-heading, .experience-date, .publication-title, .publication-description';

  var contextMenuLabels = {
    'Связаться': { ru: 'Связаться с Сергеем', en: 'Connect with Serge' },
    'Нанять': { ru: 'Нанять Сергея', en: 'Hire Serge' },
    'Связаться в LinkedIn': { ru: 'Связаться в LinkedIn', en: 'Connect on LinkedIn' },
    'Копировать изображение': { ru: 'Копировать изображение', en: 'Copy Image' },
    'Открыть изображение': { ru: 'Открыть изображение в новой вкладке', en: 'Open Image in New Tab' },
    'Сохранить изображение': { ru: 'Сохранить изображение', en: 'Save Image' },
    'Открыть видео': { ru: 'Открыть видео в новой вкладке', en: 'Open Video in New Tab' },
    'Сохранить кадр видео': { ru: 'Сохранить кадр видео как', en: 'Save Video Frame As' },
    'Сохранить видео': { ru: 'Сохранить видео как', en: 'Save Video As' },
    'Копировать текст': { ru: 'Копировать текст', en: 'Copy text' },
    'Открыть ссылку': { ru: 'Открыть ссылку в новой вкладке', en: 'Open Link in New Tab' },
    'Открыть ссылку в окне': { ru: 'Открыть ссылку в новом окне', en: 'Open Link in New Window' },
    'Скопировать адрес ссылки': { ru: 'Скопировать адрес ссылки', en: 'Copy Link Address' },
    'Назад': { ru: 'Назад', en: 'Back' },
    'Вперёд': { ru: 'Вперёд', en: 'Forward' },
    'Перезагрузить': { ru: 'Перезагрузить', en: 'Reload' }
  };
  function configureContextMenu(values) {
    if (!values) return;
    Object.keys(contextMenuLabels).forEach(function (key) {
      var value = values[key];
      if (value && (value.ru || value.en)) contextMenuLabels[key] = value;
    });
  }
  window.configureContextMenu = configureContextMenu;
  function t(key) {
    var value = contextMenuLabels[key] || {};
    return document.documentElement.lang === 'en'
      ? (value.en || value.ru || '')
      : (value.ru || value.en || '');
  }
  function telegramHref() {
    var link = document.getElementById('telegramCTA');
    return (link && link.href) || 'https://t.me/fedoroj';
  }
  function emailHref() {
    var link = document.querySelector('a[href^="mailto:"]');
    return (link && link.getAttribute('href')) || 'mailto:s.i.e.r.j.e.y@gmail.com';
  }
  function linkedinHref() {
    var link = document.querySelector('a[href*="linkedin.com"]');
    return (link && link.href) || 'https://www.linkedin.com/in/fedoroj/';
  }
  function sameUrl(first, second) {
    if (!first || !second) return false;
    try { return new URL(first, location.href).href === new URL(second, location.href).href; }
    catch (error) { return first === second; }
  }
  function videoSource(video) {
    var source = video.querySelector('source');
    return video.currentSrc || video.src || video.dataset.previewSrc || (source && source.src) || '';
  }
  function fileName(url, fallback) {
    try {
      var name = decodeURIComponent(new URL(url, location.href).pathname.split('/').pop() || '');
      return name || fallback;
    } catch (error) { return fallback; }
  }
  function download(url, name) {
    if (!url) return;
    try {
      if (new URL(url, location.href).origin !== location.origin) {
        window.open(url, '_blank', 'noopener');
        return;
      }
    } catch (error) {}
    var anchor = document.createElement('a');
    anchor.href = url;
    if (name) anchor.download = name;
    anchor.rel = 'noopener';
    anchor.style.display = 'none';
    // Синтетический клик не должен доходить до общего обработчика ссылок
    // и играть второй звук поверх звука пункта меню.
    anchor.addEventListener('click', function (event) {
      event.stopPropagation();
      event.uiSoundHandled = true;
    }, { once: true });
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
  }
  function fallbackCopy(value) {
    var area = document.createElement('textarea');
    area.value = value;
    area.setAttribute('readonly', '');
    area.style.cssText = 'position:fixed;left:-9999px;top:0';
    document.body.append(area);
    area.select();
    var copied = false;
    try { copied = document.execCommand('copy'); } catch (error) {}
    area.remove();
    showToast(!copied, 'Не удалось');
  }
  function copyText(value) {
    if (!value) { showToast(true, 'Не удалось'); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(value).then(function () {
        showToast(false);
      }, function () { fallbackCopy(value); });
    } else {
      fallbackCopy(value);
    }
  }
  function toPng(blob) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(blob);
      var image = new Image();
      image.onload = function () {
        try {
          var canvas = document.createElement('canvas');
          canvas.width = image.naturalWidth;
          canvas.height = image.naturalHeight;
          canvas.getContext('2d').drawImage(image, 0, 0);
          URL.revokeObjectURL(url);
          canvas.toBlob(function (png) { png ? resolve(png) : reject(new Error('png')); }, 'image/png');
        } catch (error) { URL.revokeObjectURL(url); reject(error); }
      };
      image.onerror = function () { URL.revokeObjectURL(url); reject(new Error('image')); };
      image.src = url;
    });
  }
  async function copyImage(src) {
    try {
      var response = await fetch(src);
      if (!response.ok) throw new Error('fetch');
      var blob = await response.blob();
      if (blob.type !== 'image/png') blob = await toPng(blob);
      if (!navigator.clipboard || !window.ClipboardItem) throw new Error('clipboard');
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      showToast(false);
    } catch (error) {
      showToast(true, 'Не удалось');
    }
  }
  function saveFrame(video) {
    try {
      if (!video.videoWidth || !video.videoHeight) throw new Error('frame');
      var canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      canvas.getContext('2d').drawImage(video, 0, 0);
      canvas.toBlob(function (blob) {
        if (!blob) { showToast(true, 'Не удалось'); return; }
        var name = fileName(videoSource(video), 'video').replace(/\.[^.]+$/, '') + '-frame.png';
        var url = URL.createObjectURL(blob);
        download(url, name);
        setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
      }, 'image/png');
    } catch (error) {
      showToast(true, 'Не удалось');
    }
  }
  function separator() {
    var line = document.createElement('div');
    line.className = 'context-menu__separator';
    line.setAttribute('role', 'separator');
    menuScroll.append(line);
  }
  function item(label, action, icon, disabled) {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'context-menu__item';
    button.setAttribute('role', 'menuitem');
    if (icon) {
      var iconNode = document.createElement('span');
      iconNode.className = 'context-menu__icon ' + icon;
      iconNode.setAttribute('aria-hidden', 'true');
      button.append(iconNode);
    }
    var text = document.createElement('span');
    text.className = 'context-menu__label';
    text.textContent = label;
    button.append(text);
    if (disabled) {
      button.disabled = true;
    } else {
      button.addEventListener('click', function (event) {
        event.preventDefault();
        event.stopPropagation();
        event.uiSoundHandled = true;
        uiSounds?.playUISound('click');
        closeMenu();
        action();
      });
    }
    menuScroll.append(button);
  }

  function detect(target) {
    var link = target.closest('a[href]');
    var image = target.closest('img');
    var video = target.closest('video');
    var imageSrc = image ? (image.currentSrc || image.src) : '';
    var videoSrc = video ? videoSource(video) : '';
    if (link && (image || video) && (sameUrl(link.href, imageSrc) || sameUrl(link.href, videoSrc))) {
      link = null;
    }
    var text = String(window.getSelection() || '').trim();
    if (!text) {
      var textNode = target.closest(TEXT_TARGETS);
      if (textNode) text = (textNode.textContent || '').trim();
    }
    return { link: link, image: image, imageSrc: imageSrc, video: video, videoSrc: videoSrc, text: text };
  }

  function navigationState() {
    var nav = window.navigation;
    if (nav && typeof nav.canGoBack === 'boolean') {
      return { back: nav.canGoBack, forward: nav.canGoForward };
    }
    return { back: history.length > 1, forward: true };
  }

  function moveIndicator(target) {
    if (!indicator) return;
    if (!target || target.disabled) {
      indicator.classList.remove('is-active');
      return;
    }
    var menuRect = menuScroll.getBoundingClientRect();
    var rect = target.getBoundingClientRect();
    indicator.style.top = (rect.top - menuRect.top + menuScroll.scrollTop) + 'px';
    indicator.style.left = (rect.left - menuRect.left) + 'px';
    indicator.style.width = rect.width + 'px';
    indicator.style.height = rect.height + 'px';
    indicator.classList.add('is-active');
  }

  function build(target) {
    menuScroll.replaceChildren();
    indicator = document.createElement('div');
    indicator.className = 'context-menu__indicator';
    indicator.setAttribute('aria-hidden', 'true');
    menuScroll.append(indicator);
    var context = detect(target);
    item(t('Связаться'), function () { window.open(telegramHref(), '_blank', 'noopener'); }, 'context-menu__icon--telegram');
    item(t('Нанять'), function () { location.href = emailHref(); }, 'context-menu__icon--mail');
    item(t('Связаться в LinkedIn'), function () { window.open(linkedinHref(), '_blank', 'noopener'); }, 'context-menu__icon--linkedin');

    var groups = [];
    if (context.link) {
      var href = context.link.href;
      groups.push([
        [t('Открыть ссылку'), function () { window.open(href, '_blank', 'noopener'); }],
        [t('Открыть ссылку в окне'), function () { window.open(href, '_blank', 'popup,width=1024,height=768,noopener'); }],
        [t('Скопировать адрес ссылки'), function () { copyText(href); }]
      ]);
    }
    if (context.image && context.imageSrc) {
      var imageSrc = context.imageSrc;
      groups.push([
        [t('Копировать изображение'), function () { copyImage(imageSrc); }],
        [t('Открыть изображение'), function () { window.open(imageSrc, '_blank', 'noopener'); }],
        [t('Сохранить изображение'), function () { download(imageSrc, fileName(imageSrc, 'image')); }]
      ]);
    }
    if (context.video && context.videoSrc) {
      var video = context.video;
      var videoSrc = context.videoSrc;
      groups.push([
        [t('Открыть видео'), function () { window.open(videoSrc, '_blank', 'noopener'); }],
        [t('Сохранить кадр видео'), function () { saveFrame(video); }],
        [t('Сохранить видео'), function () { download(videoSrc, fileName(videoSrc, 'video')); }]
      ]);
    }
    if (!context.link && !context.image && !context.video && context.text) {
      var text = context.text;
      groups.push([[t('Копировать текст'), function () { copyText(text); }]]);
    }
    if (!context.link && !context.image && !context.video && !context.text) {
      var nav = navigationState();
      groups.push([
        [t('Назад'), function () { history.back(); }, null, !nav.back],
        [t('Вперёд'), function () { history.forward(); }, null, !nav.forward],
        [t('Перезагрузить'), function () { location.reload(); }]
      ]);
    }

    if (groups.length) {
      separator();
      groups.forEach(function (group) {
        group.forEach(function (entry) {
          item(entry[0], entry[1], entry[2], entry[3]);
        });
      });
    }
  }

  function place(x, y) {
    var rect = menu.getBoundingClientRect();
    var pad = 8;
    var left = x;
    var top = y;
    if (left + rect.width > innerWidth - pad) left = Math.max(pad, x - rect.width);
    if (top + rect.height > innerHeight - pad) top = Math.max(pad, y - rect.height);
    menu.style.left = left + 'px';
    menu.style.top = top + 'px';
  }

  function openMenu(event) {
    closeMenu(false);
    lastFocus = document.activeElement;
    build(event.target);
    menu.style.left = event.clientX + 'px';
    menu.style.top = event.clientY + 'px';
    if (supportsPopover) menu.showPopover();
    else menu.hidden = false;
    menuOpen = true;
    place(event.clientX, event.clientY);
    menu.focus({ preventScroll: true });
  }

  function closeMenu(restoreFocus) {
    if (!menuOpen) return;
    menuOpen = false;
    if (supportsPopover) {
      try { menu.hidePopover(); } catch (error) {}
    } else {
      menu.hidden = true;
    }
    menuScroll.replaceChildren();
    indicator = null;
    if (restoreFocus !== false && lastFocus && lastFocus.isConnected) {
      lastFocus.focus({ preventScroll: true });
    }
    lastFocus = null;
  }

  document.addEventListener('contextmenu', function (event) {
    if (!fine.matches) return;
    if (!(event.target instanceof Element)) return;
    if (event.target.closest('.context-menu')) { event.preventDefault(); return; }
    if (event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    event.preventDefault();
    uiSounds?.playUISound('tap');
    openMenu(event);
  }, true);

  function blockPageScroll(event) {
    if (!menuOpen || menu.contains(event.target)) return;
    event.preventDefault();
  }
  window.addEventListener('wheel', blockPageScroll, { passive: false });
  window.addEventListener('touchmove', blockPageScroll, { passive: false });
  window.addEventListener('keydown', function (event) {
    if (!menuOpen || menu.contains(event.target)) return;
    if (['PageDown', 'PageUp', 'Home', 'End', ' ', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
      event.preventDefault();
    }
  });

  document.addEventListener('pointerdown', function (event) {
    if (menuOpen && !menu.contains(event.target)) closeMenu();
  }, true);
  window.addEventListener('resize', function () { closeMenu(); });
  window.addEventListener('blur', function () { closeMenu(); });
  document.addEventListener('languagechange', function () { closeMenu(); });

  menu.addEventListener('pointerenter', function () { menu.classList.add('is-hovered'); });
  menu.addEventListener('pointerover', function (event) {
    var target = event.target.closest('.context-menu__item');
    if (target && !target.disabled) {
      if (target !== document.activeElement) target.focus({ preventScroll: true });
      moveIndicator(target);
    } else {
      moveIndicator(null);
    }
  });
  // Ушли курсором из меню — снимаем подсветку и возвращаем фокус контейнеру.
  menu.addEventListener('pointerleave', function () {
    menu.classList.remove('is-hovered');
    moveIndicator(null);
    if (document.activeElement && document.activeElement.closest('.context-menu__item')) {
      menu.focus({ preventScroll: true });
    }
  });

  menu.addEventListener('keydown', function (event) {
    var items = [].slice.call(menu.querySelectorAll('.context-menu__item:not(:disabled)'));
    var index = items.indexOf(document.activeElement);
    if (event.key === 'Escape') {
      event.preventDefault();
      closeMenu();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (index < 0) {
        items[event.key === 'ArrowDown' ? 0 : items.length - 1].focus();
      } else {
        var step = event.key === 'ArrowDown' ? 1 : -1;
        var next = items[(index + step + items.length) % items.length];
        next.focus();
        moveIndicator(next);
      }
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      var edge = items[event.key === 'Home' ? 0 : items.length - 1];
      edge.focus();
      moveIndicator(edge);
    } else if (event.key === 'Tab') {
      closeMenu();
    }
  });
})();

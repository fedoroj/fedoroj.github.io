/* Тестовый вариант мягких краёв аватарки: открывается по ?avatar=feather.
   По умолчанию аватарка остаётся прежней. */
(() => {
  'use strict';
  const params = new URLSearchParams(window.location.search);
  if (params.get('avatar') !== 'feather') return;
  const avatar = document.getElementById('avatar');
  if (avatar) avatar.classList.add('is-feather');
})();

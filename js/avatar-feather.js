/* Тестовые варианты мягких краёв аватарки. По умолчанию аватарка прежняя.
   ?avatar=feather — одна маска, ?avatar=double — две маски через intersect. */
(() => {
  'use strict';
  const params = new URLSearchParams(window.location.search);
  const classes = { feather: 'is-feather', double: 'is-double' };
  const className = classes[params.get('avatar')];
  if (!className) return;
  const avatar = document.getElementById('avatar');
  if (avatar) avatar.classList.add(className);
})();

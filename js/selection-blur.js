/* Размытие содержимого внутри выделения.
   ::selection умеет только цвет текста и фона, поэтому поверх страницы
   рисуются прозрачные плашки с backdrop-filter по прямоугольникам
   Range.getClientRects(). Подсветка остаётся нативной (ядрёно-зелёной),
   под плашками размываются текст, картинки и видео.
   Слой живёт в top layer через popover, поэтому работает и в окне кейса. */
(() => {
  'use strict';

  const layer = document.createElement('div');
  layer.className = 'selection-blur';
  layer.setAttribute('aria-hidden', 'true');
  const supportsPopover = typeof layer.showPopover === 'function';
  if (supportsPopover) layer.setAttribute('popover', 'manual');
  else layer.hidden = true;
  document.body.append(layer);

  let open = false;
  let frame = 0;
  let signature = '';

  function hide() {
    if (signature) {
      layer.replaceChildren();
      signature = '';
    }
    if (!open) return;
    open = false;
    if (supportsPopover) {
      try { layer.hidePopover(); } catch (error) {}
    } else {
      layer.hidden = true;
    }
  }

  function show() {
    if (open) return;
    open = true;
    if (supportsPopover) {
      try { layer.showPopover(); } catch (error) { open = false; }
    } else {
      layer.hidden = false;
    }
  }

  // Поля ввода не трогаем: там своё нативное выделение и каретка.
  function selectedRange() {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || !selection.rangeCount) return null;
    const range = selection.getRangeAt(0);
    if (range.collapsed) return null;
    const node = range.commonAncestorContainer;
    const element = node.nodeType === 1 ? node : node.parentElement;
    if (!element || element.closest('input, textarea, select, [contenteditable="true"]')) return null;
    return range;
  }

  function update() {
    frame = 0;
    const range = selectedRange();
    if (!range) { hide(); return; }

    const rects = [];
    for (const rect of range.getClientRects()) {
      if (rect.width < 1 || rect.height < 1) continue;
      const left = Math.max(0, rect.left);
      const top = Math.max(0, rect.top);
      const right = Math.min(window.innerWidth, rect.right);
      const bottom = Math.min(window.innerHeight, rect.bottom);
      if (right - left < 1 || bottom - top < 1) continue;
      rects.push([Math.round(left), Math.round(top), Math.round(right - left), Math.round(bottom - top)]);
    }
    if (!rects.length) { hide(); return; }

    const next = rects.map(rect => rect.join(',')).join(';');
    if (next !== signature) {
      signature = next;
      layer.replaceChildren(...rects.map(([x, y, width, height]) => {
        const spot = document.createElement('span');
        spot.className = 'selection-blur__spot';
        spot.style.left = x + 'px';
        spot.style.top = y + 'px';
        spot.style.width = width + 'px';
        spot.style.height = height + 'px';
        return spot;
      }));
    }
    show();
  }

  function schedule() {
    if (frame) return;
    frame = requestAnimationFrame(update);
  }

  document.addEventListener('selectionchange', schedule);
  document.addEventListener('pointerup', schedule, true);
  document.addEventListener('keyup', schedule, true);
  // Скролл не всплывает, поэтому слушаем в capture: так ловятся и страница, и модалка.
  window.addEventListener('scroll', schedule, { passive: true, capture: true });
  window.addEventListener('resize', schedule);
})();

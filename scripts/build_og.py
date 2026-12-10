#!/usr/bin/env python3
"""OG-картинки для страниц кейсов: 1200 × 630 из обложки.

Читает cases/pages.json (его пишет scripts/build_cases.mjs), берёт первую
обложку кейса и делает центральный кроп под стандарт превью ссылок.
Запуск: python3 scripts/build_og.py
Требует Pillow: pip install pillow
"""

import json
import sys
from pathlib import Path

try:
    from PIL import Image
except ImportError:
    sys.exit('Нужен Pillow: pip install pillow')

ROOT = Path(__file__).resolve().parent.parent
WIDTH, HEIGHT = 1200, 630


def crop_cover(source: Path, target: Path) -> None:
    with Image.open(source) as image:
        image = image.convert('RGB')
        scale = max(WIDTH / image.width, HEIGHT / image.height)
        size = (round(image.width * scale), round(image.height * scale))
        image = image.resize(size, Image.LANCZOS)
        left = (image.width - WIDTH) // 2
        top = (image.height - HEIGHT) // 2
        image = image.crop((left, top, left + WIDTH, top + HEIGHT))
        target.parent.mkdir(parents=True, exist_ok=True)
        image.save(target, 'JPEG', quality=84, optimize=True, progressive=True)


def main() -> None:
    manifest = ROOT / 'cases' / 'pages.json'
    if not manifest.exists():
        sys.exit('Нет cases/pages.json — сначала node scripts/build_cases.mjs')
    data = json.loads(manifest.read_text(encoding='utf-8'))
    done = 0
    for entry in data.get('og', []):
        cover = entry.get('cover') or ''
        if not cover:
            print(f'  без обложки: {entry.get("og")}')
            continue
        source = ROOT / cover
        if not source.exists():
            print(f'  нет файла: {cover}')
            continue
        target = ROOT / entry['og']
        crop_cover(source, target)
        done += 1
        print(f'  {entry["og"]}: {target.stat().st_size / 1024:.0f} КБ')
    print(f'OG-картинок готово: {done}')


if __name__ == '__main__':
    main()

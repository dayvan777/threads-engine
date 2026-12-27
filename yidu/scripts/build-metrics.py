#!/usr/bin/env python3
"""Ширини знаків наших шрифтів: src/theme/metrics.json.

Картку для сторіс малює то react-native-svg, то полотно браузера, то скрипт. Ні в кого з них немає
спільного способу виміряти рядок, тому переноси рахуємо самі, за ширинами просто зі шрифту.

Запуск: python3 scripts/build-metrics.py   (потрібен пакет fonttools)
"""
import json
import pathlib

from fontTools.ttLib import TTFont

root = pathlib.Path(__file__).resolve().parent.parent
FONTS = ['DelaGothicOne-Regular', 'DINish-Medium', 'DINish-Bold']
SIGNS = ' !"%&\'()+,-./0123456789:;=?«»–—…’−·×°№₴€$' + ''.join(map(chr, range(0x41, 0x5B))) + ''.join(map(chr, range(0x61, 0x7B)))
SIGNS += ''.join(map(chr, range(0x410, 0x450))) + 'ҐґЄєІіЇї' + 'łńśżźćąęóŁŚŻŹĆěščřžýáíéúůäöüß' + '\u00a0'

out = {}
for name in FONTS:
    font = TTFont(root / 'assets/fonts' / f'{name}.ttf')
    cmap, hmtx, upm = font.getBestCmap(), font['hmtx'], font['head'].unitsPerEm
    out[name] = {ch: round(hmtx[cmap[ord(ch)]][0] / upm, 3) for ch in SIGNS if ord(ch) in cmap}
(root / 'src/theme/metrics.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')) + '\n')
print({k: len(v) for k, v in out.items()})

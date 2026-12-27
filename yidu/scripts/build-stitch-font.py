#!/usr/bin/env python3
"""Шрифти, якими віджет малює вишивку, і таблиця до них: src/widgets/glyphs.json.

Віджет і Dynamic Island не вміють малювати контури, а час, який тікає сам, система пише лише текстом.
Тому кожен малюнок застосунку розкладаємо на шари одного кольору, а кожен шар стає літерою:

  YiduStitch-Cloth, -Back, -Front   цифри хрестиком: тканина, нижня нитка, верхня нитка. Три шрифти, а не один,
                                    бо таймер пише лише звичайні цифри і в кожного шару вони мають бути свої
  YiduFelt                          краєвид, Клек, автобус, шлагбаум, смуги вишивки, смужка днів, кільце
  YiduSteam                         пара над чаєм: десять кадрів замість десяти цифр

Кегль дорівнює висоті малюнка: написане розміром 40 має рівно 40 точок заввишки.

Запуск: python3 scripts/build-stitch-font.py   (потрібні fonttools і skia-pathops)
Малюнки описано в src/widgets/art.ts, свіжість шрифтів перевіряє src/widgets/widgets.test.ts.
"""
import hashlib
import json
import math
import pathlib
import subprocess

from fontTools.fontBuilder import FontBuilder
from fontTools.misc.transform import Identity
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.svgLib.path import parse_path
from pathops import FillType, LineCap, LineJoin, Path, PathOp, op

ROOT = pathlib.Path(__file__).resolve().parent.parent
EM = 1700
FLIP = (1, 0, 0, -1, 0, EM)
CAPS = {'round': LineCap.ROUND_CAP, 'butt': LineCap.BUTT_CAP}
# Менше око не бачить: порошинка і дрібниця, у квадратних одиницях шрифту.
SPECK = 120
TRIFLE = 2500

dump = "process.stdout.write(JSON.stringify(require('./scripts/load.cjs').load('widgets/art.ts').SHEET))"
text = subprocess.run(['node', '-e', dump], cwd=ROOT, check=True, capture_output=True, text=True).stdout
sheet = json.loads(text)


def path_of(d, m):
    path = Path()
    parse_path(d, TransformPen(path.getPen(glyphSet=None), m))
    return path


def tidy(path):
    path.convertConicsToQuads(2)
    path.simplify(fix_winding=True, keep_starting_points=False)
    return path


def stroked(d, m, width, cap='round', dash=None):
    k = math.sqrt(abs(m[0] * m[3] - m[1] * m[2]))
    path = path_of(d, m)
    path.stroke(width * k, CAPS[cap], LineJoin.ROUND_JOIN, 4, [n * k for n in dash] if dash else None)
    return tidy(path)


def join(a, b):
    return op(a, b, PathOp.UNION)


def both(a, b):
    return op(a, b, PathOp.INTERSECTION)


def minus(a, b):
    return op(a, b, PathOp.DIFFERENCE)


def frame(width, height=EM):
    path = Path()
    pen = path.getPen(glyphSet=None)
    pen.moveTo((0, 0))
    for point in ((width, 0), (width, height), (0, height)):
        pen.lineTo(point)
    pen.closePath()
    return path


def flatten(art, m, clip, opacity, out):
    """Малюнок пласким списком фарб: (роль кольору, прозорість, контур)."""
    for a in art:
        if 'kids' in a:
            scale = a.get('scale', 1)
            inner = m.translate(a.get('x', 0), a.get('y', 0)).rotate(math.radians(a.get('rotate', 0))).scale(-scale if a.get('flip') else scale, scale)
            edge = both(tidy(path_of(a['clip'], inner)), clip) if a.get('clip') else clip
            kids, through = a['kids'], opacity * a.get('opacity', 1)
            # Шов уздовж краю: широка смуга пунктиру, зовнішню частину якої накрито тканиною. Лишаємо саму нитку.
            if a.get('clip') and len(kids) == 2 and all(k.get('d') == a['clip'] and k.get('stroke') for k in kids):
                seam, cover = kids
                line = minus(stroked(seam['d'], inner, seam['width'], seam['cap'], seam['dash']), stroked(cover['d'], inner, cover['width']))
                out.append((seam['stroke'], through, both(line, edge)))
            else:
                flatten(kids, inner, edge, through, out)
            continue
        through = opacity * a.get('opacity', 1)
        if a.get('fill'):
            out.append((a['fill'], through, both(tidy(path_of(a['d'], m)), clip)))
        if a.get('stroke'):
            out.append((a['stroke'], through, both(stroked(a['d'], m, a.get('width', 1), a.get('cap', 'round'), a.get('dash')), clip)))


def layers_of(art, box):
    """Якнайменше шарів: два шари одного кольору зливаємо, якщо нічого помітного між ними при цьому не зникне."""
    k = EM / box['height']
    paints = []
    flatten(art, Identity.scale(k, k).translate(-box['x'], -box['y']), frame(box['width'] * k), 1, paints)
    layers, above = [], Path()
    for role, opacity, path in reversed(paints):
        visible = minus(path, above)
        if visible.area > SPECK:
            layers.insert(0, [role, opacity, path, visible])
        if opacity == 1:
            above = join(above, path)

    def lost(i, j):
        """Скільки видимого зникне, якщо підняти нижній шар до верхнього і якщо опустити верхній до нижнього."""
        between = layers[i + 1:j]
        return sum(both(layers[i][2], k[3]).area for k in between), sum(both(layers[j][3], k[2]).area for k in between)

    while True:
        pairs = [(min(lost(i, j)), i, j) for i, a in enumerate(layers) for j, b in enumerate(layers) if i < j and a[:2] == b[:2]]
        cost, i, j = min(pairs, default=(math.inf, 0, 0))
        if cost > TRIFLE:
            return [layer[:3] for layer in layers]
        up, _ = lost(i, j)
        one = [*layers[i][:2], join(layers[i][2], layers[j][2]), join(layers[i][3], layers[j][3])]
        at = j if up == cost else i
        layers[at] = one
        del layers[i if at == j else j]


def glyph_of(path):
    pen = TTGlyphPen(None)
    tidy(path).draw(TransformPen(Cu2QuPen(pen, 1), FLIP))
    return pen.glyph()


def write(name, family, style, signs):
    """signs: {знак: (контур або None, ширина)}"""
    names = {ch: f'u{ord(ch):04X}' for ch in signs}
    fb = FontBuilder(EM, isTTF=True)
    fb.setupGlyphOrder(['.notdef', *names.values()])
    fb.setupCharacterMap({ord(ch): n for ch, n in names.items()})
    glyphs = {'.notdef': TTGlyphPen(None).glyph(), **{names[ch]: glyph_of(path) if path else TTGlyphPen(None).glyph() for ch, (path, _) in signs.items()}}
    fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics({'.notdef': (EM // 2, 0), **{names[ch]: (round(width), getattr(glyphs[names[ch]], 'xMin', 0)) for ch, (_, width) in signs.items()}})
    fb.setupHorizontalHeader(ascent=EM, descent=0)
    fb.setupNameTable({'familyName': family, 'styleName': style, 'uniqueFontIdentifier': f'Yidu;{name}', 'fullName': f'{family} {style}', 'psName': name, 'version': 'Version 1.0', 'copyright': 'Yidu'})
    fb.setupOS2(sTypoAscender=EM, sTypoDescender=0, sTypoLineGap=0, usWinAscent=EM, usWinDescent=0, fsSelection=0x40, achVendID='YIDU')
    fb.setupPost(keepGlyphNames=False)
    fb.updateHead(created=3786825600, modified=3786825600)
    fb.font.recalcTimestamp = False
    file = ROOT / 'assets/fonts' / f'{name}.ttf'
    fb.save(file)
    print(f'{file.name}: {file.stat().st_size // 1024} КБ, {len(signs)} знаків')


def crosses(cells, size, thread):
    """Хрестики в клітинках (x, y), так само, як у застосунку: src/art/rushnyk.ts."""
    pad = size * 0.16
    d = ''.join(
        f'M{x * size + pad} {y * size + pad}L{(x + 1) * size - pad} {(y + 1) * size - pad}M{(x + 1) * size - pad} {y * size + pad}L{x * size + pad} {(y + 1) * size - pad}'
        for x, y in cells
    )
    return stroked(d, Identity, size * thread) if d else None


# Цифри хрестиком.
cell = EM / sheet['rows']
grow = Identity.scale(cell, cell)
parts = {
    'Cloth': lambda s: tidy(path_of(s['under'], grow)),
    'Back': lambda s: stroked(s['back'], grow, sheet['thread']),
    'Front': lambda s: stroked(s['front'], grow, sheet['thread']),
}
for style, draw in parts.items():
    write(f'YiduStitch-{style}', f'Yidu Stitch {style}', 'Regular', {s['ch']: (draw(s), s['width'] * cell) for s in sheet['signs']})

# Малюнки.
felt, table = {}, {'from': hashlib.sha1(text.encode()).hexdigest(), 'pictures': {}, 'patterns': {}}
free = iter(range(0xE000, 0xF8FF))
for name, drawing in sheet['pictures'].items():
    box = drawing['box']
    width = box['width'] * EM / box['height']
    rows = []
    for role, opacity, path in layers_of(drawing['art'], box):
        ch = chr(next(free))
        felt[ch] = (path, width)
        rows.append([ch, role] if opacity == 1 else [ch, role, round(opacity, 2)])
    table['pictures'][name] = [round(box['width'] / box['height'], 4), rows]
    print(name, len(rows), 'шарів')

# Смуги вишивки: одна літера це один мотив разом із проміжком до наступного.
for pattern in sheet['patterns']:
    rows = pattern['rows']
    size = EM / len(rows)
    path = crosses([(x, y) for y, row in enumerate(rows) for x, c in enumerate(row) if c == pattern['mark']], size, sheet['thread'])
    if path is None:
        continue
    ch = chr(next(free))
    width = (len(rows[0]) + 1) * size
    felt[ch] = (path, width)
    table['patterns'][pattern['id']] = [ch, len(rows), round(width / EM, 4)]

# Проміжок між стібками дороги: ним ділимо смугу, яку система заповнює сама.
gap = Path()
pen = gap.getPen(glyphSet=None)
pen.moveTo((2 * EM, 0))
for point in ((3.25 * EM, 0), (3.25 * EM, EM), (2 * EM, EM)):
    pen.lineTo(point)
pen.closePath()
ch = chr(next(free))
felt[ch] = (gap, 3.25 * EM)
table['patterns']['gap'] = [ch, 1, 3.25]

# Смужка днів: у «2» вишито два хрестики згори, у «c» лишилось неторканим решту стовпчика.
high = sheet['column']
size = EM / high
for n in range(high + 1):
    felt[str(n)] = (crosses([(0, y) for y in range(n)], size, 0.46), size)
    felt['abcdefgh'[n]] = (crosses([(0, y) for y in range(n, high)], size, 0.3), size)

# Кільце: від дванадцятої за годинниковою стрілкою, кожна літера на стібок довша.
ring = sheet['ring']
size = EM * 0.078
lap = Path()
table['ring'] = ''
for i in range(ring):
    turn = Identity.translate(EM / 2, EM / 2).rotate(math.radians(360 / ring * (i + 0.5))).translate(0, -(EM - size) / 2)
    lap = join(lap, stroked(f'M{-size * 0.34} {-size * 0.34}L{size * 0.34} {size * 0.34}M{size * 0.34} {-size * 0.34}L{-size * 0.34} {size * 0.34}', turn, size * 0.42))
    ch = chr(next(free))
    felt[ch] = (Path(lap), EM)
    table['ring'] += ch
write('YiduFelt', 'Yidu Felt', 'Regular', felt)

steam = sheet['steam']
k = EM / steam['height']
write('YiduSteam', 'Yidu Steam', 'Regular', {**{str(i): (stroked(d, Identity.scale(k, k), steam['stroke']), steam['width'] * k) for i, d in enumerate(steam['paths'])}, ':': (None, 0)})

(ROOT / 'src/widgets/glyphs.json').write_text(json.dumps(table, ensure_ascii=True, separators=(',', ':')) + '\n')

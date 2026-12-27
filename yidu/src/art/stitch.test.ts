import { CELLS, stitchesIn, stitchFit, stitchText } from './stitch';

const digits = '0123456789';

test('кожна цифра рівна: 17 рядів, однакова ширина рядів, жодного порожнього краю', () => {
  for (const ch of digits) {
    const rows = CELLS[ch];
    expect(rows).toHaveLength(17);
    expect(new Set(rows.map((r) => r.length)).size).toBe(1);
    expect(rows.some((r) => r.startsWith('#'))).toBe(true);
    expect(rows.some((r) => r.endsWith('#'))).toBe(true);
  }
});

test('симетричні цифри симетричні, а дев’ятка це перевернута шістка', () => {
  const mirror = (r: string) => [...r].reverse().join('');
  for (const ch of '08') expect(CELLS[ch].map(mirror)).toEqual(CELLS[ch]);
  expect([...CELLS['6']].reverse().map(mirror)).toEqual(CELLS['9']);
});

test('стежків у малюнку рівно стільки, скільки клітинок, і кожен це два схрещені штрихи', () => {
  const s = stitchText('75', 10);
  const cells = [...'75'].flatMap((ch) => [...CELLS[ch].join('')]).filter((c) => c === '#').length;
  expect(stitchesIn('75')).toBe(cells);
  expect(s.under.match(/M/g)).toHaveLength(cells);
  expect(s.back.match(/M/g)).toHaveLength(cells);
  expect(s.front.match(/M/g)).toHaveLength(cells);
});

test('двозначні числа однієї ширини, тож під час гортання дат нічого не стрибає', () => {
  const wide = new Set(['20', '44', '75', '90', '88'].map((n) => stitchFit(n, 362, 200).width));
  expect(wide.size).toBe(1);
});

test('число вміщається і в ширину, і у висоту, хай скільки в ньому знаків', () => {
  for (const text of ['0', '7', '75', '124', '1:20', '12:05']) {
    const f = stitchFit(text, 362, 170);
    expect(f.width).toBeLessThanOrEqual(362);
    expect(f.height).toBeLessThanOrEqual(170);
    expect(f.cell).toBeGreaterThan(4);
  }
});

test('незнайомий знак не ламає рядок: мінус є, решта пропускається', () => {
  expect(stitchesIn('−3')).toBeGreaterThan(stitchesIn('3'));
  expect(stitchesIn('3?')).toBe(stitchesIn('3'));
});

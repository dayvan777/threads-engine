import { MOTIFS } from '@/data/motifs';
import { REGIONS, STYLES } from '@/data/embroidery';
import { crossPath, dayRows, rushnyk, tile } from './rushnyk';
import { isPaint, type Art } from './shape';

const trip = (id: string, days: number, code: 'PL' | 'RO' | 'DE' = 'PL') => ({ id, code, days, label: `${id}` });
const crosses = (d: string) => (d.match(/M/g) ?? []).length / 2;

describe('мотиви', () => {
  it('кожен симетричний зліва направо і має рівні рядки', () => {
    for (const [name, rows] of Object.entries(MOTIFS))
      for (const row of rows) {
        expect([name, row.length]).toEqual([name, rows[0].length]);
        expect([name, [...row].reverse().join('')]).toEqual([name, row]);
      }
  });

  it('стібок лягає навскіс двома нитками у своїй клітинці', () => {
    expect(crossPath(['.#', '#.'], '#', 10)).toBe('M11.6 1.6L18.4 8.4M18.4 1.6L11.6 8.4M1.6 11.6L8.4 18.4M8.4 11.6L1.6 18.4');
  });

  it('мотив повторюється, поки вміщається, і стоїть посередині', () => {
    const rows = tile(['###'], 11, 1);
    expect(rows).toEqual(['###.###.###']);
    expect(tile(['###'], 13, 1)[0]).toBe('.###.###.###.');
  });
});

describe('рушник', () => {
  const style = STYLES[0];

  it('кожен день поїздки це один хрестик у смужці під візерунком', () => {
    const { bands } = rushnyk([trip('a', 12)], style, { width: 340, cell: 4 });
    expect(crosses(bands[0].daysPath)).toBe(12);
  });

  it('дев’яносто днів теж вміщаються, нічого не губиться', () => {
    const { bands } = rushnyk([trip('a', 90)], style, { width: 340, cell: 4 });
    expect(crosses(bands[0].daysPath)).toBe(90);
  });

  it('без ширини рушник просто порожній: схований екран звітує про нуль', () => {
    expect(dayRows(5, 0)).toEqual([]);
    expect(dayRows(5, -Infinity)).toEqual([]);
    expect(rushnyk([trip('a', 5)], STYLES[0], { width: 0, cell: 0 })).toEqual({ bands: [], height: 0 });
  });

  it('довша поїздка дає ширшу смугу', () => {
    const { bands } = rushnyk([trip('long', 20), trip('short', 2)], style, { width: 340, cell: 4 });
    expect(bands[0].height).toBeGreaterThan(bands[1].height);
  });

  it('сусідні смуги різні, а нова поїздка зверху не перешиває старих', () => {
    const old = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => trip(id, 10));
    const before = rushnyk(old, style, { width: 340, cell: 4 }).bands.map((b) => b.motif);
    before.forEach((m, i) => i > 0 && expect(m).not.toBe(before[i - 1]));
    const after = rushnyk([trip('new', 10), ...old], style, { width: 340, cell: 4 }).bands.map((b) => b.motif);
    expect(after.slice(1)).toEqual(before);
  });

  it('смуги йдуть одна під одною і не налазять', () => {
    const { bands, height } = rushnyk([trip('a', 5), trip('b', 30, 'RO'), trip('c', 1, 'DE')], style, { width: 340, cell: 4 });
    bands.forEach((b, i) => i > 0 && expect(b.y).toBeGreaterThanOrEqual(bands[i - 1].y + bands[i - 1].height));
    expect(height).toBeGreaterThan(bands[2].y + bands[2].height);
  });

  it('кожна тема малюється: є нитка і немає порожніх контурів', () => {
    const paints = (art: readonly Art[]): string[] => art.flatMap((a) => (isPaint(a) ? [a.d] : 'kids' in a ? paints(a.kids) : []));
    for (const s of STYLES)
      for (const b of rushnyk([trip('a', 9), trip('b', 2)], s, { width: 340, cell: 4 }).bands) {
        const drawn = paints(b.art);
        expect(drawn.length).toBeGreaterThan(1);
        expect(drawn.every((d) => d.length > 0)).toBe(true);
      }
  });
});

it('жоден край не забуто: 24 області, Київщина разом із Києвом, і Крим', () => {
  expect(REGIONS).toHaveLength(25);
  expect(REGIONS.map((r) => r.name)).toEqual([...REGIONS.map((r) => r.name)].sort((a, b) => a.localeCompare(b, 'uk')));
  // Крим без теми: орьнек має намалювати кримськотатарський художник.
  expect(REGIONS.filter((r) => r.styles.length === 0).map((r) => r.name)).toEqual(['Крим']);
});

import * as fc from 'fast-check';
import { stampWidth } from '@/components/stamp-layout';
import { LAP, stampPage } from './page-layout';

const HEIGHT = 0.66;
const items = fc.array(fc.record({ id: fc.uuid(), days: fc.integer({ min: 1, max: 120 }) }), { minLength: 1, maxLength: 24 });
const widths = fc.integer({ min: 288, max: 1072 });

describe('сторінка паспорта', () => {
  it('що довша поїздка, то більший штамп', () => {
    expect(stampWidth(2)).toBeLessThan(stampWidth(7));
    expect(stampWidth(7)).toBeLessThan(stampWidth(14));
    expect(stampWidth(14)).toBe(stampWidth(60));
  });

  it('два звичайні штампи стають поруч навіть на найвужчому iPhone', async () => {
    await fc.assert(
      fc.property(fc.uuid(), fc.uuid(), (a, b) => {
        const { spots } = stampPage(
          [
            { id: a, days: 4 },
            { id: b, days: 7 },
          ],
          325,
        );
        expect(spots[1].x).toBeGreaterThan(spots[0].x + 100);
        expect(spots[1].y).toBeLessThan(spots[0].y + 40);
      }),
    );
  });

  it('великі штампи, які стоять по одному, чергують боки, а не липнуть до лівого краю', () => {
    const { spots } = stampPage(
      ['a', 'b', 'c', 'd'].map((id) => ({ id, days: 14 })),
      340,
    );
    const sides = spots.map((s) => (s.x + s.width / 2 < 170 ? 'left' : 'right'));
    expect(sides).toEqual(['left', 'right', 'left', 'right']);
  });

  it('на широкій сторінці ряд іде зліва направо і стоїть посередині', () => {
    const { spots } = stampPage(
      ['a', 'b', 'c'].map((id) => ({ id, days: 5 })),
      600,
    );
    expect(spots[1].x).toBeGreaterThan(spots[0].x + 100);
    expect(spots[2].x).toBeGreaterThan(spots[1].x + 100);
    const right = 600 - (spots[2].x + spots[2].width);
    expect(Math.abs(spots[0].x - right)).toBeLessThan(2);
  });

  it('жоден штамп не вилазить за сторінку і не закриває сусідній більше ніж краєм', async () => {
    await fc.assert(
      fc.property(items, widths, (list, width) => {
        const { spots, height } = stampPage(list, width);
        expect(spots.map((s) => s.id)).toEqual(list.map((i) => i.id));
        for (const a of spots) {
          expect(a.x).toBeGreaterThanOrEqual(0);
          expect(a.y).toBeGreaterThanOrEqual(0);
          expect(a.x + a.width).toBeLessThanOrEqual(width);
          expect(a.y + a.width * HEIGHT).toBeLessThanOrEqual(height + 0.01);
          for (const b of spots) {
            if (a === b) continue;
            const across = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
            const down = Math.min(a.y + a.width * HEIGHT, b.y + b.width * HEIGHT) - Math.max(a.y, b.y);
            expect(Math.min(across, down)).toBeLessThanOrEqual(LAP + 0.01);
          }
        }
      }),
    );
  });

  it('та сама сторінка завжди має той самий вигляд', () => {
    const list = [
      { id: 'a', days: 4 },
      { id: 'b', days: 17 },
      { id: 'c', days: 2 },
    ];
    expect(stampPage(list, 326)).toEqual(stampPage(list, 326));
  });

  it('новіші штампи не опиняються нижче за старіші більше ніж на один ряд', async () => {
    await fc.assert(
      fc.property(items, widths, (list, width) => {
        const { spots } = stampPage(list, width);
        for (let i = 1; i < spots.length; i++) expect(spots[i].y).toBeGreaterThanOrEqual(spots[i - 1].y - 150);
      }),
    );
  });
});

import { faded, FELT } from './icons';
import { type Art, isGroup } from './shape';

const colors = (art: readonly Art[]): string[] =>
  art.flatMap((a) =>
    isGroup(a) ? colors(a.kids) : 'text' in a ? [a.fill] : [a.fill, a.stroke].filter((c): c is string => c !== undefined),
  );

test('закрита вкладка втрачає колір, але світле лишається світлішим за темне', () => {
  const seen: number[] = [];
  const art = faded(
    [{ d: 'M0 0', fill: '#FFFFFF' }, { d: 'M0 0', fill: '#F2452E' }, { kids: [{ d: 'M0 0', stroke: '#1C2536' }] }],
    (light) => {
      seen.push(light);
      return `L${light.toFixed(2)}`;
    },
  );
  expect(seen[0]).toBe(1);
  expect(seen[1]).toBeLessThan(seen[0]);
  expect(seen[2]).toBeLessThan(seen[1]);
  expect(colors(art)).toEqual(['L1.00', expect.stringMatching(/^L0\.4/), expect.stringMatching(/^L0\.1/)]);
});

test('жоден значок не лишається з яскравою ниткою, коли його знебарвлено', () => {
  for (const { still, moving = [] } of Object.values(FELT))
    for (const c of colors(faded([...still, ...moving], () => 'gray'))) expect(c).toBe('gray');
});

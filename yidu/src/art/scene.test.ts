import { isGroup, isPaint } from './shape';
import { hills, ridge, sunRise, TILE } from './scene';
import { light } from '@/theme/tokens';

test('пагорби повторюються без стику: через кожні TILE точок та сама висота', () => {
  const r = ridge({
    base: 60,
    waves: [
      [1, 14, 0.4],
      [2, 7, 1.9],
    ],
    width: TILE * 3,
  });
  for (const x of [0, 33, 210, 479]) {
    expect(r.at(x)).toBeCloseTo(r.at(x + TILE), 6);
    expect(r.at(x)).toBeCloseTo(r.at(x + TILE * 2), 6);
  }
});

test('контур пагорба виходить за краї, тож збоку шва не видно', () => {
  const r = ridge({ base: 60, waves: [[1, 10, 0]], width: 500 });
  const xs = [...r.d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => Number(m[1]));
  expect(Math.min(...xs)).toBeLessThanOrEqual(-20);
  expect(Math.max(...xs)).toBeGreaterThanOrEqual(520);
});

test('дерева й стовп стоять на пагорбі, а не висять у повітрі', () => {
  const { far, mid } = hills(light.scene.go, 402);
  for (const layer of [far, mid]) {
    const things = layer.kids.filter((k) => isGroup(k) && k.x !== undefined && k.x > 0);
    expect(things.length).toBeGreaterThan(0);
    for (const t of things) expect(isGroup(t) && Math.abs((t.y ?? 0) - layer.ground(t.x ?? 0))).toBeLessThan(6);
  }
});

test('ширини вистачає, щоб пейзаж проїхав цілу плитку і не показав порожнечі', () => {
  const { near } = hills(light.scene.go, 402);
  const face = near.kids.find((k) => isPaint(k));
  expect(near.width).toBeGreaterThanOrEqual(402 + TILE);
  expect(face).toBeDefined();
});

test('сонце високо, коли днів багато, і сідає, коли вони закінчуються', () => {
  expect(sunRise(90)).toBe(1);
  expect(sunRise(0)).toBe(0);
  expect(sunRise(45)).toBeGreaterThan(sunRise(14));
  // За тиждень до кінця видно рівно пів диска.
  expect(sunRise(8)).toBeGreaterThan(0.4);
  expect(sunRise(8)).toBeLessThan(0.6);
  expect(sunRise(500)).toBe(1);
  expect(sunRise(-3)).toBe(0);
});

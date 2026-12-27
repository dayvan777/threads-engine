import { bounds, felt, isGroup, isPaint, seamGroup } from './shape';

const square = 'M0 0H40V40H0Z';

test('клапоть має товщину знизу, обличчя зверху і шов усередині', () => {
  const nodes = felt(square, { fill: '#ffffff', edge: '#cccccc', seam: '#999999' });
  const [edge, face, seam] = nodes;
  expect(isGroup(edge) && edge.y).toBe(4);
  expect(isPaint(face) && face.fill).toBe('#ffffff');
  expect(isGroup(seam) && seam.clip).toBe(square);
});

test('без шва і без товщини лишається сама форма', () => {
  expect(felt(square, { fill: '#fff', edge: '#ccc', thick: 0 })).toHaveLength(1);
});

test('шов лежить на заданій відстані від краю: зверху його обрізає смуга кольору тканини', () => {
  const { kids } = seamGroup(square, { fill: '#fff', seam: '#999', inset: 5, width: 1.6 });
  const [thread, cover] = kids;
  expect(isPaint(thread) && thread.width).toBeCloseTo(2 * (5 + 1.6));
  expect(isPaint(thread) && thread.dash).toBeTruthy();
  expect(isPaint(cover) && cover.width).toBe(10);
  expect(isPaint(cover) && cover.stroke).toBe('#fff');
});

test('межі контуру рахуються з абсолютних точок: на них спирається розкладка нашивок', () => {
  expect(bounds('M10 20L30 60L-5 40Z')).toEqual({ x: -5, y: 20, width: 35, height: 40 });
});

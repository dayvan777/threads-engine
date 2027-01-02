import { paint, type Pen } from './paint';
import type { Art } from './shape';

/** Замість справжнього полотна записуємо, що на ньому робили. */
function recorder() {
  const log: string[] = [];
  const stack: number[] = [];
  const pen = new Proxy({ globalAlpha: 1 } as Record<string, unknown>, {
    get: (own, name: string) =>
      name in own
        ? own[name]
        : (...args: unknown[]) => {
            if (name === 'save') stack.push(own.globalAlpha as number);
            if (name === 'restore') own.globalAlpha = stack.pop();
            log.push(`${name}(${args.map((a) => (typeof a === 'object' && !Array.isArray(a) ? 'path' : JSON.stringify(a))).join(',')})`);
          },
    set: (own, name: string, value) => {
      own[name] = value;
      log.push(`${name}=${value}`);
      return true;
    },
  }) as unknown as Pen;
  return { pen, log };
}
const draw = (art: Art[]) => {
  const { pen, log } = recorder();
  paint(pen, art, (d) => ({ d }) as unknown as Path2D);
  return log;
};

it('група рухається, обрізається і повертає все на місце', () => {
  const log = draw([{ x: 10, y: 20, rotate: 90, scale: 2, flip: true, clip: 'M0 0H5V5Z', kids: [{ d: 'M0 0H1', fill: '#fff' }] }]);
  expect(log).toEqual([
    'save()',
    'translate(10,20)',
    `rotate(${Math.PI / 2})`,
    'scale(-2,2)',
    'clip(path)',
    'save()',
    'fillStyle=#fff',
    'fill(path)',
    'restore()',
    'restore()',
  ]);
});

it('штрих має товщину, пунктир і рівні кінці, коли так сказано', () => {
  const log = draw([{ d: 'M0 0H9', stroke: '#f00', width: 3, dash: [4, 2], cap: 'butt' }]);
  expect(log).toEqual(expect.arrayContaining(['strokeStyle=#f00', 'lineWidth=3', 'setLineDash([4,2])', 'lineCap=butt', 'stroke(path)']));
  expect(log.join()).not.toContain('fill(');
});

it('прозорість вкладених груп множиться', () => {
  const { pen, log } = recorder();
  paint(pen, [{ opacity: 0.5, kids: [{ opacity: 0.5, kids: [{ d: 'M0 0', fill: '#000' }] }] }], (d) => ({ d }) as unknown as Path2D);
  expect(log).toContain('globalAlpha=0.25');
  expect(pen.globalAlpha).toBe(1);
});

it('слова пишуться своїм шрифтом із потрібним вирівнюванням', () => {
  const log = draw([{ text: 'Їду', x: 5, y: 6, size: 40, font: 'DINish-Bold', fill: '#123', anchor: 'middle', spacing: 2 }]);
  expect(log).toEqual(expect.arrayContaining(['font=40px "DINish-Bold"', 'textAlign=center', 'letterSpacing=2px', 'fillText("Їду",5,6)']));
});

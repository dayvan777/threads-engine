import { type Art, isGroup, isWords } from './shape';

/** Частина Canvas 2D, якої нам досить. */
export type Pen = CanvasRenderingContext2D;

/** Малює дані з `src/art` на полотні браузера: з нього виходить картинка, яку можна зберегти. */
export function paint(pen: Pen, art: readonly Art[], path: (d: string) => Path2D = (d) => new Path2D(d)): void {
  for (const a of art) {
    pen.save();
    if (a.opacity !== undefined) pen.globalAlpha *= a.opacity;
    if (isGroup(a)) {
      const { x = 0, y = 0, rotate, scale = 1, flip } = a;
      if (x || y) pen.translate(x, y);
      if (rotate) pen.rotate((rotate * Math.PI) / 180);
      if (scale !== 1 || flip) pen.scale(flip ? -scale : scale, scale);
      if (a.clip) pen.clip(path(a.clip));
      paint(pen, a.kids, path);
    } else if (isWords(a)) {
      pen.font = `${a.size}px "${a.font}"`;
      pen.fillStyle = a.fill;
      pen.textAlign = a.anchor === 'middle' ? 'center' : a.anchor === 'end' ? 'right' : 'left';
      if (a.spacing) pen.letterSpacing = `${a.spacing}px`;
      pen.fillText(a.text, a.x, a.y);
    } else {
      const shape = path(a.d);
      if (a.fill) {
        pen.fillStyle = a.fill;
        pen.fill(shape);
      }
      if (a.stroke) {
        pen.strokeStyle = a.stroke;
        pen.lineWidth = a.width ?? 1;
        pen.lineCap = a.cap ?? 'round';
        pen.lineJoin = 'round';
        pen.setLineDash(a.dash ? [...a.dash] : []);
        pen.stroke(shape);
      }
    }
    pen.restore();
  }
}

import type { Style } from '@/data/embroidery';
import { qrArt } from '../qr';
import { at } from '../shape';
import { band, type Card, clothGround, full, PAD, ROOM, sheet, sign, text, W } from './stage';

const HEIGHT = 1500;
/** Код займає майже всю ширину: що більші стібки, то звідки легше його зняти камерою. */
const CODE = 880;

/** Рушничок із вишитим QR: його показують на екрані або надсилають картинкою. */
export function kinCard({ link, names, style }: { link: string; names: string; style: Style }): Card {
  const ground = clothGround(style);
  const size = { width: W, height: HEIGHT };
  const top = band(style, 34, 8);
  const title = text('Дні одне одного', {
    y: top.height + 142,
    size: 84,
    color: ground.ink,
    font: 'display',
    anchor: 'middle',
    x: W / 2,
    max: ROOM,
    one: true,
    move: 'still',
  });
  const who = text(names, {
    y: title.bottom + 66,
    size: 44,
    color: ground.sub,
    anchor: 'middle',
    x: W / 2,
    max: ROOM,
    one: true,
    move: 'still',
  });
  const qr = qrArt(link);
  const y = who.bottom + 40;
  return {
    ...size,
    spoken: `QR-код з днями: ${names}. Наведи на нього камеру іншого iPhone`,
    layers: [
      { art: [sheet(ground.bg, size)], box: full(W, HEIGHT), move: 'still' },
      top.layer,
      title.layer,
      who.layer,
      {
        art: [at((W - CODE) / 2, y, qr.art, { scale: CODE / qr.size })],
        box: { x: (W - CODE) / 2, y, width: CODE, height: CODE },
        move: 'still',
      },
      sign(ground, HEIGHT - PAD - 104, 132, ['Наведи камеру іншого iPhone', 'або встав код у розділі «Рідні»']),
    ],
  };
}

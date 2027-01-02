import { type Art, isGroup, isWords, moveOf } from './shape';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const attr = (name: string, value: string | number | undefined) =>
  value === undefined ? '' : ` ${name}="${typeof value === 'string' ? esc(value) : value}"`;

/** Малюнок рядком SVG: для скриптів, які готують іконку, наліпки й картинки магазину. */
export function svgOf(
  art: readonly Art[],
  box: { x: number; y: number; width: number; height: number },
  size: { width: number; height: number } = box,
  name = 'c',
): string {
  let id = 0;
  const draw = (a: Art): string => {
    if (isGroup(a)) {
      const clip = a.clip ? `${name}${id++}` : undefined;
      const inner = a.kids.map(draw).join('');
      const defs = clip ? `<clipPath id="${clip}"><path d="${a.clip}"/></clipPath>` : '';
      return `${defs}<g${attr('transform', moveOf(a))}${attr('opacity', a.opacity)}${attr('clip-path', clip && `url(#${clip})`)}>${inner}</g>`;
    }
    if (isWords(a))
      return `<text x="${a.x}" y="${a.y}" font-size="${a.size}"${attr('font-family', a.font)}${attr('fill', a.fill)}${attr('text-anchor', a.anchor)}${attr('letter-spacing', a.spacing)}${attr('opacity', a.opacity)}>${esc(a.text)}</text>`;
    return `<path d="${a.d}"${attr('fill', a.fill ?? 'none')}${attr('stroke', a.stroke)}${a.stroke ? attr('stroke-width', a.width ?? 1) + attr('stroke-dasharray', a.dash?.join(' ')) + ` stroke-linecap="${a.cap ?? 'round'}" stroke-linejoin="round"` : ''}${attr('opacity', a.opacity)}/>`;
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size.width}" height="${size.height}" viewBox="${box.x} ${box.y} ${box.width} ${box.height}">${art.map(draw).join('')}</svg>`;
}

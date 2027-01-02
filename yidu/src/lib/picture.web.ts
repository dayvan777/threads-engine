import type Svg from 'react-native-svg';
import { paint } from '@/art/paint';
import type { Art } from '@/art/shape';

export type Shot = { svg: Svg | null; art: readonly Art[]; width: number; height: number; scale?: number; name: string };

export const CAN_SAVE = false;

function draw({ art, width, height, scale = 1 }: Shot): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const pen = canvas.getContext('2d');
  if (!pen) throw new Error('no canvas');
  pen.scale(scale, scale);
  paint(pen, art);
  return canvas;
}

/** Готова картинка адресою: її показують на екрані, щоб зберегти довгим натиском. */
export const pictureUrl = (shot: Shot): string | null => draw(shot).toDataURL('image/png');

export async function copyPicture(shot: Shot): Promise<void> {
  const blob = new Promise<Blob>((resolve, reject) =>
    draw(shot).toBlob((b) => (b ? resolve(b) : reject(new Error('no image'))), 'image/png'),
  );
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
}

export async function sharePicture(_shot: Shot): Promise<void> {
  throw new Error('native only');
}
export async function savePicture(_shot: Shot): Promise<'saved' | 'denied'> {
  return 'denied';
}

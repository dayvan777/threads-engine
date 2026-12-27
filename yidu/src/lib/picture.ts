import { File, Paths } from 'expo-file-system';
import { Asset, requestPermissionsAsync } from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import { PixelRatio } from 'react-native';
import type Svg from 'react-native-svg';
import type { Art } from '@/art/shape';

export type Shot = {
  /** Малюнок на екрані: на iPhone картинку робить він сам. */
  svg: Svg | null;
  art: readonly Art[];
  width: number;
  height: number;
  /** Скільки точок картинки в одній точці малюнка. */
  scale?: number;
  name: string;
};

/** «Збереження» в браузері це картинка на екрані, на iPhone справжній запис у Фото. */
export const CAN_SAVE = true;

/** PNG у тимчасовій теці. Система сама множить розмір на щільність екрана, тому тут на неї ділимо. */
async function toFile({ svg, width, height, scale = 1, name }: Shot): Promise<File> {
  if (!svg) throw new Error('no picture');
  const k = scale / PixelRatio.get();
  const base64 = await new Promise<string>((resolve) => svg.toDataURL(resolve, { width: width * k, height: height * k }));
  const file = new File(Paths.cache, `${name}.png`);
  if (file.exists) file.delete();
  await file.write(base64.replace(/\s/g, ''), { encoding: 'base64' });
  return file;
}

export async function sharePicture(shot: Shot): Promise<void> {
  const file = await toFile(shot);
  await Sharing.shareAsync(file.uri, { mimeType: 'image/png', UTI: 'public.png' });
}

/** Просимо лише право додати картинку: фото застосунок не бачить. */
export async function savePicture(shot: Shot): Promise<'saved' | 'denied'> {
  const { granted } = await requestPermissionsAsync(true);
  if (!granted) return 'denied';
  const file = await toFile(shot);
  await Asset.create(file.uri);
  return 'saved';
}

/** Лише браузер показує картинку сам. */
export const pictureUrl = (_shot: Shot): string | null => null;
export const copyPicture = async (_shot: Shot): Promise<void> => {
  throw new Error('web only');
};

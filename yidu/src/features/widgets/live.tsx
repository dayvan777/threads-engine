import { useFonts } from 'expo-font';
import { useMemo } from 'react';
import { Picture } from '@/components/art';
import { widgetFit } from '@/domain/widget';
import { painter, type Scene } from '@/widgets/place';
import { TABLES } from '@/widgets/tables';
import { draw } from './draw';

/** Рахує той самий код, який вшито у віджет: на малюнку не може бути того, чого немає на телефоні. */
export const { days, queue } = painter(TABLES);

/** Екран iPhone 17 Pro. Усе на намальованому телефоні в його точках, а потім разом зменшується. */
export const SCREEN = { width: 402, height: 874 };
export const FIT = widgetFit(SCREEN);
export const SMALL = Math.round(170 * FIT.k);
export const MEDIUM = 338;
/** Прямокутний на заблокованому екрані; круглий це `FIT.lock`. */
export const PLATE = 160;

/** Літерами-малюнками пише лише віджет, тому вони завантажуються разом із цим екраном, а не з застосунком. */
export const useFelt = (): boolean =>
  useFonts({
    'YiduStitch-Cloth': require('@/assets/fonts/YiduStitch-Cloth.ttf'),
    'YiduStitch-Back': require('@/assets/fonts/YiduStitch-Back.ttf'),
    'YiduStitch-Front': require('@/assets/fonts/YiduStitch-Front.ttf'),
    YiduFelt: require('@/assets/fonts/YiduFelt.ttf'),
    YiduSteam: require('@/assets/fonts/YiduSteam.ttf'),
  })[0];

type Props = {
  scene: Scene;
  width: number;
  height: number;
  radius?: number;
  now?: number;
  /** Яким кольором світить система, коли віджет не має власних. */
  tint?: string;
};

/** Віджет малюнком. Слів для VoiceOver не має: їх каже телефон, на якому він стоїть. */
export function Sewn({ scene, width, height, radius, now, tint }: Props) {
  const art = useMemo(() => draw(scene, width, height, { radius, now, tint }), [scene, width, height, radius, now, tint]);
  const box = useMemo(() => ({ x: 0, y: 0, width, height }), [width, height]);
  return <Picture art={art} box={box} width={width} height={height} />;
}

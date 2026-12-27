import { memo, useMemo } from 'react';
import { View } from 'react-native';
import { band, W } from '@/art/cards';
import { Picture } from '@/components/art';
import type { Style } from '@/data/embroidery';

/** Шматок візерунка потрібної ширини, від самого краю. */
export const strap = (style: Style, cell: number, width: number) => {
  const { layer, height } = band(style, 0, cell, 6, width);
  return { art: layer.art, box: { x: (W - width) / 2, y: 0, width, height } };
};

/** Клаптик тканини з шматком візерунка посередині. */
export const Scrap = memo(function Scrap({ style, size }: { style: Style; size: number }) {
  const { art, box } = useMemo(() => strap(style, size / 23, size + 40), [style, size]);
  return (
    <View style={{ marginLeft: -20, height: '100%', width: box.width, justifyContent: 'center' }}>
      <Picture art={art} box={box} width={box.width} />
    </View>
  );
});

import { View } from 'react-native';
import { figure } from '@/theme/figure';
import { T } from './text';

type Props = {
  children: string | number;
  /** Скільки місця є для числа. */
  width: number;
  height: number;
  color?: string;
};

/** Головне число екрана: на всю ширину, без зайвого місця навколо цифр. */
export function Figure({ children, width, height, color }: Props) {
  const text = String(children);
  const f = figure(text, { width, height });
  // Рядок шрифту вищий за самі цифри й виступає за край: без pointerEvents він ловив би дотики до кнопок над числом.
  return (
    <View style={{ height: f.box, justifyContent: 'flex-end', pointerEvents: 'none' }}>
      <T color={color} maxFontSizeMultiplier={1} style={f.text}>
        {text}
      </T>
    </View>
  );
}

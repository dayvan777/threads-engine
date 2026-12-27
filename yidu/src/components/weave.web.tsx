import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/theme';

/** Лляне тло: дрібне переплетення ниток. У браузері його малює CSS, тож воно чітке на будь-якому екрані. */
export function Weave() {
  const { weave } = useTheme();
  const thread = (w: number, h: number) => `radial-gradient(${w}px ${h}px at 1.3px 1.3px, ${weave} 98%, transparent)`;
  const style = { backgroundImage: `${thread(1.2, 0.45)}, ${thread(0.45, 1.2)}`, backgroundSize: '7px 7px', pointerEvents: 'none' };
  return <View aria-hidden style={[StyleSheet.absoluteFill, style as object]} />;
}

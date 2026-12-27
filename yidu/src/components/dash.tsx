import { type StyleProp, View, type ViewStyle } from 'react-native';
import Svg, { Line } from 'react-native-svg';

/**
 * Пунктир уздовж одного боку: розмітка дороги, лінія відриву, нитка. Рамкою його не зробити:
 * iOS малює пунктирну рамку лише тоді, коли вона однакова з усіх боків.
 */
export function Dash({
  color,
  width = 3,
  dash = [8, 6],
  upright,
  opacity,
  round,
  style,
}: {
  color: string;
  width?: number;
  dash?: readonly [number, number];
  /** Згори вниз. */
  upright?: boolean;
  opacity?: number;
  round?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const half = width / 2;
  return (
    <View aria-hidden pointerEvents="none" style={[upright ? { width } : { height: width }, style]}>
      <Svg width="100%" height="100%">
        <Line
          x1={upright ? half : round ? half : 0}
          y1={upright ? (round ? half : 0) : half}
          x2={upright ? half : '100%'}
          y2={upright ? '100%' : half}
          stroke={color}
          strokeOpacity={opacity}
          strokeWidth={width}
          strokeDasharray={dash.join(' ')}
          strokeLinecap={round ? 'round' : 'butt'}
        />
      </Svg>
    </View>
  );
}

import { View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';

/**
 * Шов по краю клаптя: ним позначено все, що натискається.
 * Лінія лежить на самому краю полотна, тож половину її ширини обрізано: лишається рівно `width`.
 */
export function Seam({
  color,
  radius,
  inset = 5,
  width = 1.6,
  opacity = 0.7,
}: {
  color: string;
  radius: number;
  inset?: number;
  width?: number;
  opacity?: number;
}) {
  return (
    <View aria-hidden pointerEvents="none" style={{ position: 'absolute', left: inset, top: inset, right: inset, bottom: inset }}>
      <Svg width="100%" height="100%">
        <Rect
          width="100%"
          height="100%"
          rx={Math.max(0, radius - inset)}
          fill="none"
          stroke={color}
          strokeOpacity={opacity}
          strokeWidth={width * 2}
          strokeDasharray="7 5.5"
        />
      </Svg>
    </View>
  );
}

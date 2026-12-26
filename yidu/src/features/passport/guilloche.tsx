import { memo } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@/theme';

const W = 600;
const H = 400;

/** Одна хвиля захисної сітки. */
const wave = (y: number, phase: number) => {
  let d = `M0 ${(y + Math.sin(phase) * 16).toFixed(1)}`;
  for (let x = 20; x <= W; x += 20) d += `L${x} ${(y + Math.sin(phase + x / 46) * 16 * Math.cos(x / 190 + phase / 3)).toFixed(1)}`;
  return d;
};
const LINES = Array.from({ length: 22 }, (_, i) => wave(i * 19, i * 0.34)).join('');

/** Ледь помітна сітка, як на сторінках паспорта. */
export const Guilloche = memo(function Guilloche() {
  const theme = useTheme();
  return (
    <View pointerEvents="none" style={{ position: 'absolute', inset: 0 }}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice">
        <Path d={LINES} stroke={theme.line} strokeWidth={0.9} fill="none" />
      </Svg>
    </View>
  );
});

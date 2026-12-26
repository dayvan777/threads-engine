import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@/theme';
import { type IconName, ICONS } from './icon-paths';

export type { IconName };

const hidden = process.env.EXPO_OS === 'web' ? { 'aria-hidden': true } : { accessible: false };

/** Іконка лише для ока: зміст завжди в підписі поруч або в accessibilityLabel кнопки. */
export function Icon({ name, size = 20, color }: { name: IconName; size?: number; color?: string }) {
  const theme = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 256 256" {...hidden} style={{ flexShrink: 0 }}>
      <Path d={ICONS[name]} fill={color ?? theme.ink} />
    </Svg>
  );
}

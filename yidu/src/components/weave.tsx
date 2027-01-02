import { Image, StyleSheet } from 'react-native';
import dark from '@/assets/images/weave-dark.png';
import light from '@/assets/images/weave-light.png';
import { useTheme } from '@/theme';

/** Лляне тло: дрібне переплетення ниток. Плитку повторює система, тож пам'яті воно не їсть. */
export function Weave() {
  const theme = useTheme();
  return (
    <Image
      aria-hidden
      accessible={false}
      source={theme.dark ? dark : light}
      resizeMode="repeat"
      style={[StyleSheet.absoluteFill, { width: undefined, height: undefined, pointerEvents: 'none' }]}
    />
  );
}

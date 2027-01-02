import { memo, useMemo } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { ICON, iconArt, type IconKind } from '@/art/app-icon';
import type { StyleId } from '@/data/embroidery';
import { useTheme } from '@/theme';
import { Picture } from './art';

/** Заокруглення іконки на iOS: частка від її боку. */
export const SQUIRCLE = 0.2237;

type Props = {
  size: number;
  kind?: IconKind;
  /** Чия вишивка на іконці з рушником. */
  embroidery?: StyleId;
  style?: StyleProp<ViewStyle>;
};

/** Іконка Їду, як на початковому екрані телефона. На темному тлі iOS додає іконкам світлий край. */
export const AppIcon = memo(function AppIcon({ size, kind = 'letter', embroidery, style }: Props) {
  const { dark } = useTheme();
  const round = size * SQUIRCLE;
  const art = useMemo(() => iconArt(kind, embroidery), [kind, embroidery]);
  return (
    <View style={[{ width: size, height: size, borderRadius: round, borderCurve: 'continuous', overflow: 'hidden' }, style]}>
      <Picture art={art} box={ICON} width={size} />
      {dark && (
        <View
          style={[
            StyleSheet.absoluteFill,
            { borderRadius: round, borderCurve: 'continuous', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' },
          ]}
        />
      )}
    </View>
  );
});

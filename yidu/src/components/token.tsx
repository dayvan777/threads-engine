import { memo } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { THREAD as C } from '@/art/thread';
import { useTheme } from '@/theme';
import { Icon, type IconName } from './icon';
import { Seam } from './seam';

/** Котушки ниток, з яких шиємо дрібні речі. */
export type Spool = 'blue' | 'yellow' | 'red' | 'green' | 'orange' | 'navy' | 'plum';
export const SPOOL: Record<Spool, { face: string; edge: string; ink: string }> = {
  blue: { face: C.blue, edge: C.blueEdge, ink: '#FFFFFF' },
  yellow: { face: C.yellow, edge: C.yellowEdge, ink: '#4A3203' },
  red: { face: C.red, edge: C.redEdge, ink: '#FFFFFF' },
  green: { face: '#2F9A57', edge: '#1F7040', ink: '#FFFFFF' },
  orange: { face: '#FF8A3D', edge: '#CC611A', ink: '#4A1D00' },
  navy: { face: '#2C3957', edge: '#151D30', ink: '#FFFFFF' },
  plum: { face: '#8E3F6D', edge: '#652A4C', ink: '#FFFFFF' },
};

type Props = {
  icon: IconName;
  color?: Spool;
  size?: number;
  /** Ще не пришито: лише крейдяний контур. */
  chalk?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Клаптик зі значком: річ у торбі, рядок списку, стаття. Крейда означає «ще ні». */
export const Token = memo(function Token({ icon, color = 'blue', size = 40, chalk, style }: Props) {
  const theme = useTheme();
  const { face, edge, ink } = SPOOL[color];
  const thick = Math.max(2, Math.round(size * 0.075));
  const round = { borderRadius: size * 0.3, borderCurve: 'continuous' } as const;
  return (
    <View aria-hidden pointerEvents="none" style={[{ width: size, height: size + thick }, style]}>
      {!chalk && <View style={[StyleSheet.absoluteFill, round, { top: thick, backgroundColor: edge }]} />}
      <View
        style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, round, !chalk && { backgroundColor: face }]}
      >
        {chalk && <Seam color={theme.faint} radius={size * 0.3} inset={1} width={1.8} />}
        <Icon name={icon} size={Math.round(size * 0.56)} color={chalk ? theme.faint : ink} />
      </View>
    </View>
  );
});

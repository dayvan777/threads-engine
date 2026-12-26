import type { ReactNode } from 'react';
import { View } from 'react-native';
import { radius, useTheme } from '@/theme';

export const RAIL = 32;
const TRACK = 20;

/** У темній темі лінія темна, інакше на білому не видно вогників. */
export function useTrack(): string {
  const theme = useTheme();
  return theme.dark ? theme.raised : theme.ink;
}

/** Відрізок лінії: пункти кордону і майбутні зміни правил нанизані на неї, як станції. */
export function Rail({ up, down, children }: { up: boolean; down: boolean; children?: ReactNode }) {
  const track = { position: 'absolute' as const, left: (RAIL - TRACK) / 2, width: TRACK, backgroundColor: useTrack() };
  // Кінці лінії заокруглені й виходять за крайню станцію рівно на половину своєї ширини.
  const cap = TRACK / 2;
  return (
    <View style={{ width: RAIL, alignItems: 'center', justifyContent: 'center' }}>
      {up && <View style={{ ...track, top: 0, bottom: '50%' }} />}
      {down && <View style={{ ...track, top: '50%', bottom: 0 }} />}
      {children && !(up && down) && <View style={{ ...track, top: '50%', marginTop: -cap, height: TRACK, borderRadius: cap }} />}
      {children}
    </View>
  );
}

/**
 * Вогник станції. Колір лише тоді, коли він щось означає; `faded`: показання вже старе;
 * `main`: сюди зараз найшвидше, лінія тут ширша.
 */
export function Node({ color, faded, main }: { color?: string; faded?: boolean; main?: boolean }) {
  const theme = useTheme();
  const track = useTrack();
  const lamp = main ? 18 : 10;
  return (
    <View style={{ width: main ? RAIL : TRACK, height: main ? RAIL : TRACK, borderRadius: radius.full, backgroundColor: main ? track : undefined, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: lamp,
          height: lamp,
          borderRadius: radius.full,
          backgroundColor: color,
          opacity: faded ? 0.5 : 1,
          borderWidth: color ? 0 : 2,
          borderColor: theme.faint,
        }}
      />
    </View>
  );
}

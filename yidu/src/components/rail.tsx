import { type ReactNode, useMemo } from 'react';
import { View } from 'react-native';
import { sewButton } from '@/art/scene';
import { radius, useTheme, type Verdict } from '@/theme';
import { Picture } from './art';
import { Dash } from './dash';

export const RAIL = 40;
const TRACK = 20;

/** Відрізок дороги: пункти кордону і майбутні зміни правил пришиті до неї ґудзиками. */
export function Rail({ up, down, children }: { up: boolean; down: boolean; children?: ReactNode }) {
  const theme = useTheme();
  const road = theme.dark ? '#090E19' : theme.scene.go.road;
  const track = { position: 'absolute' as const, left: (RAIL - TRACK) / 2, width: TRACK, backgroundColor: road };
  const cap = TRACK / 2;
  return (
    <View style={{ width: RAIL, alignItems: 'center', justifyContent: 'center' }}>
      {/* Кінці дороги заокруглені й виходять за крайній пункт рівно на половину її ширини. */}
      <View
        style={{
          ...track,
          top: up ? 0 : '50%',
          bottom: down ? 0 : '50%',
          marginTop: up ? 0 : -cap,
          marginBottom: down ? 0 : -cap,
          borderRadius: 0,
          borderTopLeftRadius: up ? 0 : cap,
          borderTopRightRadius: up ? 0 : cap,
          borderBottomLeftRadius: down ? 0 : cap,
          borderBottomRightRadius: down ? 0 : cap,
        }}
      />
      <Dash
        upright
        color="#FFFFFF"
        opacity={0.38}
        width={2}
        dash={[8, 8]}
        style={{ position: 'absolute', left: RAIL / 2 - 1, top: up ? 0 : '50%', bottom: down ? 0 : '50%' }}
      />
      {children}
    </View>
  );
}

const CLOTH: Record<Verdict, 'blue' | 'yellow' | 'red'> = { go: 'blue', warn: 'yellow', stop: 'red' };

/**
 * Пункт на дорозі: пришитий ґудзик кольору відповіді. Без показання лише крейдяне коло.
 * `faded`: показання вже старе; `main`: сюди зараз найшвидше, ґудзик більший.
 */
export function Node({ state, faded, main }: { state?: Verdict; faded?: boolean; main?: boolean }) {
  const theme = useTheme();
  const r = main ? 17 : 12;
  const cloth = state && theme.patch[CLOTH[state]];
  const art = useMemo(() => (cloth ? sewButton(r, { face: cloth.face, edge: cloth.edge, thick: 3 }) : null), [cloth, r]);
  if (!art)
    return (
      <View
        style={{
          width: 22,
          height: 22,
          borderRadius: radius.full,
          borderWidth: 1.5,
          borderStyle: 'dashed',
          borderColor: '#A9B7CE',
          backgroundColor: theme.dark ? '#1A2232' : '#33405C',
        }}
      />
    );
  return (
    <View style={{ opacity: faded ? 0.55 : 1 }}>
      <Picture art={art} box={{ x: -r, y: -r, width: r * 2, height: r * 2 + 3 }} width={r * 2} />
    </View>
  );
}

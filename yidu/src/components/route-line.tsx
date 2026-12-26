import { View } from 'react-native';
import { radius } from '@/theme';
import { T } from './text';

const TRACK = 10;
const STOP = 22;

type End = { name: string; note?: string };

/**
 * Кордон як відрізок лінії: з якого боку і куди. З `progress` (0–1) видно, де ти зараз,
 * без нього обидві станції рівні. Малюнок лише для ока: назви під ним читаються як текст.
 */
export function RouteLine({ from, to, progress, ink, sub, bg, faint }: { from: End; to: End; progress?: number; ink: string; sub: string; bg: string; faint: string }) {
  const moving = progress !== undefined;
  const at = moving ? `${Math.round(Math.min(1, Math.max(0, progress)) * 100)}%` : '100%';
  const stop = (side: 'left' | 'right', filled: boolean) => (
    <View style={{ position: 'absolute', [side]: 0, width: STOP, height: STOP, borderRadius: radius.full, borderWidth: 6, borderColor: ink, backgroundColor: filled ? ink : bg }} />
  );
  return (
    <View style={{ gap: 8 }}>
      <View aria-hidden style={{ height: STOP, justifyContent: 'center' }}>
        <View style={{ height: TRACK, marginHorizontal: STOP / 2, borderRadius: radius.full, backgroundColor: moving ? faint : ink, overflow: 'hidden' }}>
          {moving && <View style={{ width: at as `${number}%`, height: TRACK, backgroundColor: ink }} />}
        </View>
        {stop('left', moving)}
        {stop('right', false)}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 16 }}>
        <Side {...from} ink={ink} sub={sub} />
        <Side {...to} ink={ink} sub={sub} right />
      </View>
    </View>
  );
}

function Side({ name, note, ink, sub, right }: End & { ink: string; sub: string; right?: boolean }) {
  const align = { textAlign: right ? ('right' as const) : ('left' as const) };
  return (
    <View style={{ flexShrink: 1, maxWidth: '58%' }}>
      <T v="strong" color={ink} style={align}>
        {name}
      </T>
      {note && (
        <T v="small" color={sub} style={align}>
          {note}
        </T>
      )}
    </View>
  );
}

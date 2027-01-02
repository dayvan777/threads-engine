import { router } from 'expo-router';
import { View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { HUM, Vehicle } from '@/components/checkpoint';
import { Press } from '@/components/press';
import { T } from '@/components/text';
import { crossing } from '@/data/crossings';
import { clock } from '@/lib/uk';
import { useNow } from '@/state/hooks';
import { useStore } from '@/state/store';
import { radius, useTheme } from '@/theme';

/** Шматок дороги, на якому людина стоїть зараз: таймер черги видно з будь-якого екрана. `side`: вузька бокова панель. */
export function QueueBar({ height, side }: { height: number; side?: boolean }) {
  const { scene } = useTheme();
  const calm = useReducedMotion();
  const queue = useStore((s) => s.queue);
  const now = useNow(1000);
  if (!queue) return null;
  const place = crossing(queue.crossingId);
  const { road, roadEdge, onRoad } = scene.go;
  const name = place ? (side ? place.ua : `У черзі, ${place.ua}`) : 'У черзі';
  return (
    <Press
      onPress={() => router.push('/queue')}
      accessibilityLabel={`Таймер черги${place ? `, ${place.ua}` : ''}. Відкрити`}
      patch={{ face: road, edge: roadEdge, seam: 'rgba(255,255,255,0.42)', radius: radius.l, thick: 4, inset: 5 }}
      style={{ height }}
      face={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 14, paddingRight: 18, overflow: 'hidden' }}
    >
      {/* Шов знизу це і є розмітка: колеса стоять просто на ній. */}
      <Animated.View style={[{ alignSelf: 'flex-end', marginBottom: 5 }, !calm && HUM]}>
        <Vehicle mode={queue.mode} />
      </Animated.View>
      <View style={side ? { flex: 1 } : { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <T v="smallStrong" color={onRoad} numberOfLines={1} style={!side && { flex: 1 }}>
          {name}
        </T>
        <T v="num" color={onRoad} style={{ fontVariant: ['tabular-nums'] }}>
          {clock(now - queue.startedAt)}
        </T>
      </View>
    </Press>
  );
}

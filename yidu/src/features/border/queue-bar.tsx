import { router } from 'expo-router';
import { View } from 'react-native';
import { Icon } from '@/components/icon';
import { Press } from '@/components/press';
import { T } from '@/components/text';
import { crossing } from '@/data/crossings';
import { clock } from '@/lib/uk';
import { useNow } from '@/state/hooks';
import { useStore } from '@/state/store';
import { radius, useTheme } from '@/theme';

/** Таймер черги, який видно з будь-якого екрана. На iOS 26 живе над панеллю вкладок, як плеєр. */
export function QueueBar() {
  const theme = useTheme();
  const queue = useStore((s) => s.queue);
  const now = useNow(1000);
  if (!queue) return null;
  const place = crossing(queue.crossingId);
  return (
    <Press
      onPress={() => router.push('/queue')}
      accessibilityLabel={`Таймер черги${place ? `, ${place.ua}` : ''}. Відкрити`}
      style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, borderRadius: radius.full }}
    >
      <Icon name="timer" size={20} />
      <View style={{ flex: 1 }}>
        <T v="smallStrong" numberOfLines={1}>
          {place ? `У черзі, ${place.ua}` : 'У черзі'}
        </T>
      </View>
      <T v="strong" color={theme.ink} style={{ fontVariant: ['tabular-nums'] }}>
        {clock(now - queue.startedAt)}
      </T>
    </Press>
  );
}

import { router } from 'expo-router';
import { View } from 'react-native';
import { Icon } from '@/components/icon';
import { Press } from '@/components/press';
import { Stitched } from '@/components/stitched';
import { Stork } from '@/components/stork';
import { T } from '@/components/text';
import { days, plural } from '@/lib/uk';
import { radius, useTheme } from '@/theme';
import { useYear } from './use-year';

/** Запрошення в «Рік у дорозі». Немає поїздок, немає й підсумків. */
export function YearCard() {
  const theme = useTheme();
  const recap = useYear();
  if (!recap) return null;
  const { year, trips, days: count } = recap.view;
  const c = theme.patch.blue;
  return (
    <Press
      onPress={() => router.push('/year')}
      accessibilityLabel={`Рік у дорозі, ${year}. Подивитись підсумки`}
      patch={{ ...c, radius: radius.xl, inset: 6 }}
      face={{ minHeight: 148, paddingLeft: 22, paddingRight: 8, paddingVertical: 18, flexDirection: 'row', overflow: 'hidden' }}
    >
      <View style={{ flex: 1, gap: 8, justifyContent: 'center' }}>
        <T v="h1" color={c.ink}>
          Рік у дорозі
        </T>
        <Stitched colors={theme.scene.go} width={150} height={44} sew={false}>
          {String(year)}
        </Stitched>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <T v="smallStrong" color={c.ink}>
            {`${trips} ${plural(trips, 'поїздка', 'поїздки', 'поїздок')}, ${days(count)}`}
          </T>
          <Icon name="arrow-right" size={18} color={c.ink} />
        </View>
      </View>
      <View aria-hidden style={{ width: 118, alignSelf: 'flex-end', height: 118, marginBottom: -18 }}>
        <Stork size={166} mood="happy" flip style={{ position: 'absolute', right: -34, top: -6 }} />
      </View>
    </Press>
  );
}

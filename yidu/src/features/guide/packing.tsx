import { router } from 'expo-router';
import { View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { LAND } from '@/art/scene';
import { Amount } from '@/components/amount';
import { Button, IconButton } from '@/components/button';
import { ROAD } from '@/components/checkpoint';
import { Bubble } from '@/components/bubble';
import { Dash } from '@/components/dash';
import { Scene } from '@/components/scene';
import { Stork, storkSize } from '@/components/stork';
import { T } from '@/components/text';
import { country } from '@/data/countries';
import { type CheckItem, checklistFor, progress } from '@/domain/checklist';
import { sayPacking, sayPlan } from '@/domain/say';
import { checkTrip, type Trip } from '@/domain/travel';
import { days } from '@/lib/uk';
import { useWidth } from '@/lib/width';
import { useToday } from '@/state/hooks';
import { useStore } from '@/state/store';
import { EDGE, radius, useTheme } from '@/theme';
import { Checklist } from './checklist';
import { Sack, sackHeight } from './sack';

const none: string[] = [];
const KLEK = 104;

/** Збори: торба на узбіччі, яка наповнюється, Клек поруч і список саме для цієї поїздки. */
export function Packing({ trip }: { trip: Trip }) {
  const travelers = useStore((s) => s.travelers);
  const checked = useStore((s) => s.checks[trip.id] ?? none);
  const greenCard = useStore((s) => s.settings.greenCard);
  const items = checklistFor(
    trip,
    travelers.filter((t) => trip.travelerIds.includes(t.id)),
    greenCard,
  );
  return (
    <View style={{ gap: 16 }}>
      <Bag trip={trip} items={items} checked={checked} />
      <Checklist trip={trip} items={items} checked={checked} />
    </View>
  );
}

/** Ті самі збори у шторці поїздки: дні й відповідь там уже стоять угорі. */
export function TripPacking({ trip }: { trip: Trip }) {
  const travelers = useStore((s) => s.travelers);
  const checked = useStore((s) => s.checks[trip.id] ?? none);
  const greenCard = useStore((s) => s.settings.greenCard);
  const items = checklistFor(
    trip,
    travelers.filter((t) => trip.travelerIds.includes(t.id)),
    greenCard,
  );
  const packed = checked.filter((id) => items.some((x) => x.id === id));
  return (
    <View style={{ gap: 12 }}>
      <View style={{ alignItems: 'center' }}>
        <Sack packed={packed} total={items.length} width={190} />
      </View>
      <Checklist trip={trip} items={items} checked={checked} />
    </View>
  );
}

function Bag({ trip, items, checked }: { trip: Trip; items: readonly CheckItem[]; checked: readonly string[] }) {
  const theme = useTheme();
  const today = useToday();
  const trips = useStore((s) => s.trips);
  const travelers = useStore((s) => s.travelers);
  const [width, onLayout] = useWidth();
  const parked = useSharedValue(1780);
  const { start, check, verdict } = checkTrip(trip, { trips, travelers, today });
  const left = start - today;
  const when = left === 1 ? 'Завтра' : days(left);
  const where = country(trip.country).to;
  const c = theme.field[verdict.state];
  const scene = theme.scene[verdict.state];
  const [first] = verdict.who;
  const packed = checked.filter((id) => items.some((x) => x.id === id));
  const { total } = progress(items, checked);
  const full = packed.length >= total;
  const sack = Math.min(236, width * 0.58);
  return (
    <View
      onLayout={onLayout}
      style={{ borderRadius: radius.xl, borderCurve: 'continuous', backgroundColor: c.chipEdge, paddingBottom: EDGE }}
    >
      <View style={{ borderRadius: radius.xl, borderCurve: 'continuous', backgroundColor: c.bg, overflow: 'hidden' }}>
        <View
          style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 20, paddingRight: 14, paddingBottom: 0, zIndex: 1 }}
        >
          <View accessible accessibilityLabel={`${when} ${where}`} style={{ flex: 1 }}>
            <Amount v="numL" color={c.ink}>
              {when}
            </Amount>
            <T v="h2" color={c.ink} style={{ marginTop: -4 }}>
              {where}
            </T>
          </View>
          <IconButton icon="caret-right" label={`Відкрити поїздку ${where}`} on={c} onPress={() => router.push(`/trip?id=${trip.id}`)} />
        </View>
        {width > 0 && (
          <View style={{ height: Math.max(sackHeight(sack) + ROAD - 8, ROAD + storkSize(KLEK).ground + 76), marginTop: 4 }}>
            <View aria-hidden pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: ROAD, height: LAND }}>
              <Scene colors={scene} width={width} x={parked} bare />
            </View>
            <View aria-hidden style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: ROAD, backgroundColor: scene.road }}>
              <Dash
                color={scene.onRoad}
                opacity={0.3}
                width={3}
                dash={[14, 10]}
                style={{ position: 'absolute', left: 0, right: 0, bottom: 7 }}
              />
            </View>
            <View style={{ position: 'absolute', right: 10, bottom: 14 }}>
              <Sack packed={packed} total={total} width={sack} />
            </View>
            <View style={{ position: 'absolute', left: 4, bottom: ROAD - 8, height: storkSize(KLEK).ground }}>
              <Stork size={KLEK} mood={full ? 'happy' : 'talk'} cheer={packed.length} />
            </View>
            <Bubble
              style={{
                position: 'absolute',
                left: 14,
                bottom: ROAD + storkSize(KLEK).ground + 2,
                maxWidth: Math.max(140, width - sack * 0.62 - 28),
              }}
            >
              {sayPacking({ done: packed, total, left })}
            </Bubble>
          </View>
        )}
        {verdict.state !== 'go' && (
          <View style={{ backgroundColor: scene.road, paddingHorizontal: 16, paddingBottom: 16, gap: 12 }}>
            <T v="strong" color={scene.onRoad}>
              {sayPlan(check).line}
            </T>
            {verdict.why === 'passport' ? (
              <Button
                kind="go"
                size="s"
                icon="identification-card"
                label={`Змінити паспорт: ${first.name}`}
                onPress={() => router.push(`/traveler?id=${first.id}`)}
              />
            ) : (
              <Button
                kind="go"
                size="s"
                icon="calendar-dots"
                label="Підібрати інші дати"
                onPress={() => router.push(`/trip?id=${trip.id}`)}
              />
            )}
          </View>
        )}
      </View>
    </View>
  );
}

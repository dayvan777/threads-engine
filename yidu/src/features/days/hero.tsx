import { router } from 'expo-router';
import { useEffect, useMemo, useRef } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { sunRise } from '@/art/scene';
import type { Mood } from '@/art/stork';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconButton } from '@/components/button';
import { ZIGZAG, Zigzag } from '@/components/scene';
import { Stitched } from '@/components/stitched';
import { T } from '@/components/text';
import { LIMIT } from '@/domain/schengen';
import { sayAnswer, sayShort } from '@/domain/say';
import { countedStays, overview, type Traveler, tripsOf } from '@/domain/travel';
import { type Day, weekday } from '@/lib/dates';
import { haptic } from '@/lib/haptics';
import { dayMonthSmart, WEEKDAYS } from '@/lib/uk';
import { useStore } from '@/state/store';
import { time, useLayout, useTheme, type Verdict } from '@/theme';
import { People } from './people';
import { TimeStrip } from './strip';

type Props = {
  person: Traveler;
  day: Day;
  today: Day;
  onDay: (day: Day) => void;
  /** Панель на великому екрані замість смуги на всю ширину. */
  panel?: boolean;
};

/** Відстань між колонками, коли телефон лежить боком. */
const gap = 32;

const MOOD: Record<Verdict, Mood> = { go: 'ok', warn: 'worry', stop: 'worry' };

/** Краєвид із відповіддю: небо міняє колір, сонце сідає, а число перешивається разом із датою на дорозі. */
export function Hero({ person, day, today, onDay, panel }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height, gutter, content, low } = useLayout();
  const { width: full } = useWindowDimensions();
  const trips = useStore((s) => s.trips);

  const o = overview(trips, person, day, today);
  const stays = useMemo(() => countedStays(trips, person, today, day), [trips, person, today, day]);
  const own = useMemo(() => tripsOf(trips, person), [trips, person]);
  const colors = theme.field[o.state];
  const scene = theme.scene[o.state];
  const { headline, number, line } = sayAnswer(o, day, today);
  const pad = panel ? 28 : gutter + 4;
  const beside = low && !panel;
  const room = panel ? Math.min(width * 0.46, 620) - 32 - pad * 2 : beside ? (content - 8 - gap) * 0.45 : content - 8;
  const date = `${WEEKDAYS[weekday(day)]}, ${dayMonthSmart(day, today)}`;

  // Межу між «можна» і «не можна» чути рукою, коли проходиш її на шкалі.
  const felt = useRef(o.state);
  useEffect(() => {
    if (felt.current === o.state) return;
    felt.current = o.state;
    haptic[o.state === 'stop' ? 'warning' : 'tap']();
  }, [o.state]);

  const answer = (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel={`${person.name}. ${headline} ${number} ${line}`}
      style={{
        flex: beside ? 45 : undefined,
        paddingLeft: pad,
        paddingRight: beside ? 0 : pad,
        paddingTop: beside ? 16 : 24,
        gap: beside ? 12 : 14,
      }}
    >
      <T v="lead" color={colors.ink}>
        {headline}
      </T>
      <Stitched colors={scene} width={room} height={height * (panel ? 0.24 : beside ? 0.3 : 0.185)}>
        {number}
      </Stitched>
      <T v="lead" color={colors.ink}>
        {line}
      </T>
    </View>
  );
  const strip = (
    <View style={{ paddingHorizontal: beside ? 0 : pad, marginTop: beside ? 0 : -4 }}>
      <TimeStrip
        day={day}
        today={today}
        trips={own}
        stays={stays}
        until={o.until}
        opensOn={o.opensOn}
        used={o.used}
        colors={colors}
        scene={scene}
        mood={MOOD[o.state]}
        sun={sunRise(o.days)}
        bleed={beside ? 0 : pad}
        onChange={onDay}
        valueText={`${date}. ${sayShort(o)}. Використано ${o.used} з ${LIMIT}`}
      />
    </View>
  );

  return (
    <Animated.View
      style={{
        backgroundColor: colors.bg,
        transitionProperty: 'backgroundColor',
        transitionDuration: time.base,
        paddingTop: panel ? 24 : insets.top + 8,
        marginBottom: panel ? 0 : ZIGZAG,
        flex: panel ? 1 : undefined,
        justifyContent: 'space-between',
        borderRadius: panel ? 28 : 0,
        borderCurve: 'continuous',
        overflow: panel ? 'hidden' : 'visible',
      }}
    >
      {!panel && (
        // Під час відтягування вниз зверху видно той самий колір.
        <Animated.View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: '100%',
            height: 800,
            backgroundColor: colors.bg,
            transitionProperty: 'backgroundColor',
            transitionDuration: time.base,
          }}
        />
      )}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: pad, paddingRight: pad - 4 }}>
        <People colors={colors} today={today} />
        <IconButton icon="gear-six" label="Налаштування" on={colors} onPress={() => router.push('/settings')} />
      </View>

      {/* Під шестірнею, в одній колонці з нею: рядок із родиною лишається вільний. */}
      {day === today && o.over === 0 && o.until !== null && (
        <View style={{ position: 'absolute', right: pad - 4, top: (panel ? 24 : insets.top + 8) + 56, zIndex: 2 }}>
          <IconButton icon="share-fat" label="Поділитись числом" on={colors} onPress={() => router.push('/share?what=days')} />
        </View>
      )}

      {beside ? (
        <View style={{ flexDirection: 'row', gap }}>
          {answer}
          <View style={{ flex: 55, paddingRight: pad, justifyContent: 'center' }}>{strip}</View>
        </View>
      ) : (
        <>
          {answer}
          {strip}
        </>
      )}
      {!panel && (
        <View style={{ position: 'absolute', left: 0, right: 0, top: '100%' }}>
          <Zigzag color={scene.road} width={full} />
        </View>
      )}
    </Animated.View>
  );
}

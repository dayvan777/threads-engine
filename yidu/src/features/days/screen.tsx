import { useRef, useState } from 'react';
import { ScrollView, type ScrollViewInstance, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { keepClear, useTabInset } from '@/components/page';
import { Weave } from '@/components/weave';
import { DemoCard } from '@/features/settings/demo-card';
import { currentTrip } from '@/domain/travel';
import { type Day, yearMonth } from '@/lib/dates';
import { useActive, useToday } from '@/state/hooks';
import { useStore } from '@/state/store';
import { useLayout, useTheme } from '@/theme';
import { Hero } from './hero';
import { AskCard, PocketCard, useOpenAsk } from './pocket';
import { KinSection } from '@/features/kin/section';
import { YearCard } from '@/features/year/card';
import { CheckInCard, NextTripCard, PassportAlert, ReceiptCard, RemindersCard, WriteHomeCard } from './sections';

const WEB = process.env.EXPO_OS === 'web';
/** Коли підбивають підсумки року: у грудні й січні «Рік у дорозі» стоїть просто на головному екрані. */
const YEAR_MONTHS = [12, 1];

/** Патерн: панель показників. Одна відповідь на пів екрана, нижче з чого вона складається і що зробити далі. */
export function DaysScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { wide, poster, side, gutter } = useLayout();
  const bottom = useTabInset();
  const today = useToday();
  const person = useActive();
  const [picked, setPicked] = useState<Day | null>(null);
  const day = picked ?? today;
  const sample = useStore((s) => s.settings.sample);
  const trips = useStore((s) => s.trips);
  const onDay = (next: Day) => setPicked(next === today ? null : next);

  /** Показати день на шкалі: вона вгорі, тож туди й повертаємось. */
  const scroll = useRef<ScrollViewInstance>(null);
  const onShow = (next: Day) => {
    onDay(next);
    scroll.current?.scrollTo({ y: 0, animated: true });
  };

  // Поки людина там, головне відмітити виїзд. Удома головне наступна поїздка.
  const here = currentTrip(trips, person, today) !== undefined;
  // Телефон уже питає про штамп: загальна відмітка про те саме була б зайвою.
  const ask = useOpenAsk();
  const checkIn = (!ask || ask.trip) && <CheckInCard person={person} today={today} />;
  const next = <NextTripCard person={person} today={today} />;
  const main = (
    <>
      <PocketCard />
      {ask && <AskCard ask={ask} />}
      <WriteHomeCard person={person} today={today} />
      {here ? checkIn : next}
      {YEAR_MONTHS.includes(yearMonth(today).month) && <YearCard />}
      <PassportAlert person={person} today={today} />
      {here ? next : checkIn}
      <KinSection today={today} />
      <RemindersCard person={person} today={today} />
    </>
  );
  const rest = (
    <>
      <ReceiptCard person={person} day={day} today={today} onShow={onShow} />
      {sample && <DemoCard />}
    </>
  );
  const sections = poster ? (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 24 }}>
      <View style={{ flex: 1, gap: 32 }}>{main}</View>
      <View style={{ flex: 1, gap: 32 }}>{rest}</View>
    </View>
  ) : (
    <View style={{ gap: 32 }}>
      {main}
      {rest}
    </View>
  );

  if (wide && !poster)
    return (
      <View style={{ flex: 1, flexDirection: 'row', backgroundColor: theme.paper, paddingTop: insets.top }}>
        <Weave />
        <View style={{ width: '46%', maxWidth: 620, padding: 16, paddingBottom: WEB && !side ? 96 : 16 }}>
          <Hero key={person.id} panel person={person} day={day} today={today} onDay={onDay} />
        </View>
        <ScrollView
          style={[{ flex: 1 }, keepClear(bottom)]}
          contentContainerStyle={{ padding: gutter, paddingTop: 16, paddingBottom: bottom, maxWidth: 680 }}
        >
          {sections}
        </ScrollView>
      </View>
    );

  return (
    <View style={{ flex: 1, backgroundColor: theme.paper }}>
      <Weave />
      <ScrollView
        ref={scroll}
        style={[{ flex: 1 }, keepClear(bottom)]}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{ paddingBottom: bottom }}
      >
        <Hero key={person.id} person={person} day={day} today={today} onDay={onDay} />
        <View
          style={{ paddingHorizontal: gutter, paddingTop: 24, width: '100%', maxWidth: poster ? undefined : 680, marginHorizontal: 'auto' }}
        >
          {sections}
        </View>
      </ScrollView>
    </View>
  );
}

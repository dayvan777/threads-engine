import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Button } from '@/components/button';
import { Card, Section } from '@/components/card';
import { Stepper } from '@/components/controls';
import { T } from '@/components/text';
import type { CountryCode } from '@/data/countries';
import { LIMIT } from '@/domain/schengen';
import { sayPlan } from '@/domain/say';
import { checkPlan, firstCommonStart, planVerdict, type Traveler, type Trip } from '@/domain/travel';
import type { Day } from '@/lib/dates';
import { dateSpan, days, relativeDay } from '@/lib/uk';
import { useTheme } from '@/theme';

type Props = { trips: Trip[]; who: Traveler[]; country: CountryCode; today: Day; onPick: (start: Day, end: Day) => void };

/** Дат ще немає: людина каже, на скільки їде, застосунок знаходить найближче вікно. */
export function Finder({ trips, who, country, today, onPick }: Props) {
  const theme = useTheme();
  const [want, setWant] = useState(7);
  const { start, check } = useMemo(() => {
    const found = firstCommonStart(trips, who, country, today, today, want);
    const from = found ?? today;
    return { start: found, check: checkPlan({ trips, travelers: who, country, today, start: from, end: from + want - 1 }) };
  }, [trips, who, country, today, want]);

  return (
    <Section title="Дати ще не вирішено?" hint="Скажи, на скільки днів, і знайдемо найближче вікно">
      <Card style={{ gap: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <T v="strong">Їду на</T>
          <Stepper label="На скільки днів" value={want} min={1} max={LIMIT} onChange={setWant} format={days} />
        </View>
        <View style={{ height: 1, backgroundColor: theme.line }} />
        {start === null ? (
          <T color={theme.sub}>Найближчим часом такого вікна немає. Спробуй меншу кількість днів.</T>
        ) : !check.ok ? (
          // Днів колись вистачить, а паспорт із часом лише старіє.
          <T color={theme.sub}>{`${sayPlan(check).line}. Спробуй меншу кількість днів або онови паспорт.`}</T>
        ) : (
          <>
            <View>
              <T v="h2">{dateSpan(start, start + want - 1)}</T>
              <T color={theme.sub}>{start === today ? 'Можна їхати вже сьогодні' : `Найраніше, ${relativeDay(start, today)}`}</T>
              {planVerdict(check).why === 'stay' && <T color={theme.text.warn}>{sayPlan(check).title}</T>}
            </View>
            <Button kind="secondary" label="Поставити ці дати" onPress={() => onPick(start, start + want - 1)} />
          </>
        )}
      </Card>
    </Section>
  );
}

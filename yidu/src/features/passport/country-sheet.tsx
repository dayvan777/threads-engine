import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { Amount } from '@/components/amount';
import { Button } from '@/components/button';
import { List, Row } from '@/components/card';
import { CountryPatch } from '@/components/land';
import { Sheet, useOpen } from '@/components/sheet';
import { T } from '@/components/text';
import { type CountryCode, country, isCountryCode } from '@/data/countries';
import { outsideRule } from '@/data/guide';
import { passportOf } from '@/domain/passport';
import { dateRange, days, plural, roughly } from '@/lib/uk';
import { useActive, useToday } from '@/state/hooks';
import { useStore } from '@/state/store';
import { useTheme } from '@/theme';

/** Одна країна: нашивка, скільки там прожито, поїздки і що з лічильником. */
export function CountrySheet() {
  const { code } = useLocalSearchParams<{ code: string }>();
  return isCountryCode(code) ? <About code={code} /> : null;
}

function About({ code }: { code: CountryCode }) {
  const theme = useTheme();
  const today = useToday();
  const me = useActive();
  const trips = useStore((s) => s.trips);
  const open = useOpen();
  const c = country(code);
  const view = passportOf(trips, me, today);
  const place = view.places.find((p) => p.code === code);
  const mine = [...view.chalk, ...view.sewn].filter((t) => t.trip.country === code);
  return (
    <Sheet
      title={c.name}
      footer={
        <Button
          kind="go"
          icon="calendar-check"
          label={`Перевірити дати ${c.to}`}
          onPress={() => router.dismissTo(`/plan?country=${code}`)}
        />
      }
    >
      <View style={{ alignItems: 'center', gap: 12 }}>
        <CountryPatch code={code} size={168} empty={!place} />
        {place ? (
          <Amount v="numL">{days(place.days)}</Amount>
        ) : (
          <T v="h2" center>
            Нашивка ще чекає
          </T>
        )}
        <T color={theme.sub} center style={{ maxWidth: 320 }}>
          {place ? `За ${place.trips} ${plural(place.trips, 'поїздку', 'поїздки', 'поїздок')}` : "Пришиємо її, щойно ти відмітиш в'їзд"}
        </T>
      </View>
      <List>
        <Row
          icon="calendar-dots"
          title={c.schengen ? 'Дні спільні з усім Шенгеном' : 'Днів у Шенгену не забирає'}
          subtitle={c.schengen ? '90 днів зі 180 на всі країни разом' : (outsideRule(c.name) ?? 'Рахує свої дні окремо')}
          onPress={() => open(c.schengen ? '/article/rule90' : '/article/outside')}
        />
      </List>
      {mine.length > 0 && (
        <List>
          {mine.map(({ trip, start, end, days: n }) => (
            <Row
              key={trip.id}
              icon="path"
              title={roughly(trip.rough, dateRange(start, end))}
              value={days(n)}
              onPress={() => open(`/trip?id=${trip.id}`)}
            />
          ))}
        </List>
      )}
    </Sheet>
  );
}

import { router } from 'expo-router';
import { View } from 'react-native';
import { List, Row } from '@/components/card';
import { LinkRow } from '@/components/link';
import { Says } from '@/components/says';
import { T } from '@/components/text';
import { PAID_NOTE, shop } from '@/data/shops';
import { homeward } from '@/domain/homeward';
import type { Traveler } from '@/domain/travel';
import { type Day, toDay, weekday } from '@/lib/dates';
import { dayMonth, dayMonthSmart, days, WEEKDAYS } from '@/lib/uk';
import { useStore } from '@/state/store';
import { useTheme } from '@/theme';

/** Дні добігають кінця, а дати виїзду ще немає: рейс, черга і дата в одному місці. */
export function HomeCard({ person, today }: { person: Traveler; today: Day }) {
  const theme = useTheme();
  const trips = useStore((s) => s.trips);
  const greenCard = useStore((s) => s.settings.greenCard);
  const home = homeward(trips, person, today);
  if (!home) return null;
  const { trip, until } = home;
  const left = until === null ? 0 : until - today;
  const bus = shop('bus');
  const card = greenCard ? toDay(greenCard) : null;
  const border = () => {
    useStore.getState().set({ direction: 'in' });
    router.navigate('/border');
  };
  return (
    <View style={{ gap: 12 }}>
      <Says mood="talk">
        <View style={{ gap: 2 }}>
          <T v="h2">Час додому</T>
          <T color={theme.sub}>
            {until === null
              ? 'Ліміт уже позаду. Вирушай якнайшвидше.'
              : left === 0
                ? 'Сьогодні останній день. Виїзд теж рахується.'
                : `Ще ${days(left)}. Останній: ${WEEKDAYS[weekday(until)]}, ${dayMonth(until)}. Візьми запас на чергу.`}
          </T>
        </View>
      </Says>
      <List>
        {trip.transport === 'car' ? (
          <Row
            icon="car-fill"
            tone="green"
            title="Перевірити Зелену картку"
            subtitle={
              card === null
                ? 'Запиши, до якого числа вона діє'
                : card < (until ?? today)
                  ? `Діє лише до ${dayMonthSmart(card, today)}. Виїдь раніше або оформи нову`
                  : `Діє до ${dayMonthSmart(card, today)}, на дорогу вистачить`
            }
            onPress={() => router.push('/green-card')}
          />
        ) : (
          <LinkRow
            icon="ticket-fill"
            tone="yellow"
            title="Знайти рейс додому"
            subtitle={bus.paid ? PAID_NOTE : 'Відкрию сайт INFOBUS'}
            url={bus.url}
          />
        )}
        <Row icon="barricade-fill" tone="red" title="Черги в Україну" subtitle="Де коротше і коли краще їхати" onPress={border} />
        <Row
          icon="calendar-check-fill"
          tone="blue"
          title="Записати дату виїзду"
          subtitle="Перевірю, чи вистачить днів кожному"
          onPress={() => router.push(`/trip?id=${trip.id}`)}
        />
      </List>
    </View>
  );
}

import { router } from 'expo-router';
import { List, Row, Section } from '@/components/card';
import { DayPatch } from '@/components/day-patch';
import { Token } from '@/components/token';
import { guests } from '@/domain/kin';
import type { Day } from '@/lib/dates';
import { type Kin, useKinList } from '@/state/kin';
import { countOf, lineOf } from './where';

/** Рядки рідних: число кожного і де людина зараз. */
export const kinRows = (list: readonly Kin[], today: Day) =>
  list.flatMap((k) =>
    k.shared
      ? guests(k.id, k.shared).map((g, i) => (
          <Row
            key={g.traveler.id}
            lead={<DayPatch o={countOf(g, today)} />}
            title={g.traveler.name}
            subtitle={lineOf(g, today)}
            onPress={() => router.push(`/r?id=${k.id}&who=${i}`)}
          />
        ))
      : [
          <Row
            key={k.id}
            lead={<Token icon="lock-simple" size={44} chalk />}
            title={k.name}
            subtitle="Більше не показує свої дні"
            onPress={() => router.push(`/r?id=${k.id}`)}
          />,
        ],
  );

/** «Рідні» на головному екрані. Поки нікого немає, один тихий рядок, а не ще одна картка. */
export function KinSection({ today }: { today: Day }) {
  const list = useKinList();
  const show = () => router.push('/kin');
  if (!list.length)
    return (
      <List>
        <Row
          lead={<Token icon="heart-fill" color="red" size={44} />}
          title="Показати дні рідним"
          subtitle="Щоб не питали, коли ти вдома"
          onPress={show}
        />
      </List>
    );
  return (
    <Section title="Рідні" action={{ label: 'Показати мої дні', onPress: show }}>
      <List>{kinRows(list, today)}</List>
    </Section>
  );
}

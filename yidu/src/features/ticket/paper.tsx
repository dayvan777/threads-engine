import type { ReactNode } from 'react';
import { View } from 'react-native';
import { sewButton } from '@/art/scene';
import { Picture } from '@/components/art';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Dash } from '@/components/dash';
import type { IconName } from '@/components/icon';
import { TRANSPORT } from '@/components/pickers';
import { T } from '@/components/text';
import { Tear } from '@/components/ticket';
import { Token } from '@/components/token';
import { country, type CountryCode } from '@/data/countries';
import { halvesOf, type Leg, type Place, type Ticket } from '@/domain/ticket';
import type { Day } from '@/lib/dates';
import { dayMonthSmart } from '@/lib/uk';
import { useTheme } from '@/theme';

const landName = ({ land }: Place) => (land === 'UA' ? 'Україна' : country(land).name);
const hour = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
const unique = (list: string[]) => [...new Set(list)];

/** Один край дороги: місце, країна, день і година. `ask`: місця на квитку не видно, і замість нього питання. */
type Edge = { title: string; under?: string; when?: string; ask?: boolean };

function edge(ask: string, place: Place | undefined, day: Day | undefined, minutes: number | undefined, today: Day): Edge {
  const when = [day !== undefined && dayMonthSmart(day, today), minutes !== undefined && hour(minutes)].filter(Boolean).join(', ');
  return {
    ...(place ? { title: place.town ?? landName(place) } : { title: ask, ask: true }),
    ...(place?.town && { under: landName(place) }),
    ...(when && { when }),
  };
}

type Props = {
  ticket: Ticket;
  /** Країна, яку вибрала людина: стає туди, де на квитку порожньо. */
  chosen: CountryCode | null;
  today: Day;
  /** Дороги назад немає: можна додати ще квиток. */
  onAddBack?: () => void;
};

/** Прочитане, намальоване як паперовий квиток. Дорога туди й дорога назад відриваються по перфорації. */
export function PaperTicket({ ticket, chosen, today, onAddBack }: Props) {
  const { there, back } = halvesOf(ticket);
  const { stay } = ticket;
  const abroad: Place | undefined = chosen ? { land: chosen } : undefined;
  const road = (title: string, legs: Leg[]) => {
    const [first, last] = [legs[0], legs[legs.length - 1]];
    const stops = unique(legs.slice(1).flatMap((l) => l.from?.town ?? []));
    const ride = first.transport && TRANSPORT[first.transport];
    return (
      <Half
        title={title}
        by={first.carrier ?? ride?.label}
        icon={ride?.icon ?? 'path'}
        from={edge('Звідки?', first.from ?? (legs === back ? abroad : undefined), first.depart, first.leaves, today)}
        to={edge(
          'Куди?',
          last.to ?? (legs === there ? abroad : undefined),
          last.arrive === first.depart ? undefined : last.arrive,
          last.lands,
          today,
        )}
        note={stops.length ? `Пересадка: ${stops.join(', ')}` : undefined}
      />
    );
  };
  const halves: ReactNode[] = [
    there.length > 0 && road(back.length || onAddBack ? 'Туди' : 'Дорога', there),
    back.length > 0 && road('Назад', back),
    !ticket.legs.length && stay && (
      <Half
        title="Житло"
        by={stay.place && unique([stay.place.town ?? '', landName(stay.place)].filter(Boolean)).join(', ')}
        icon="bed"
        from={{ title: 'Заїзд', when: dayMonthSmart(stay.from, today) }}
        to={{ title: 'Виїзд', when: stay.to === undefined ? undefined : dayMonthSmart(stay.to, today) }}
      />
    ),
    onAddBack && <Missing onAdd={onAddBack} />,
  ].filter(Boolean);
  return (
    <Card pad={0} style={{ overflow: 'hidden' }}>
      {halves.map((half, i) => (
        <View key={i}>
          {i > 0 && <Tear />}
          {half}
        </View>
      ))}
    </Card>
  );
}

function Half({ title, by, icon, from, to, note }: { title: string; by?: string; icon: IconName; from: Edge; to: Edge; note?: string }) {
  const theme = useTheme();
  const side = (e: Edge) => [e.ask ? `${e.title} Не видно` : e.title, e.under, e.when].filter(Boolean).join(', ');
  const spoken = [`${side(from)} – ${side(to)}`, by, note].filter(Boolean).join('. ');
  return (
    <View accessible accessibilityLabel={`${title}: ${spoken}`} style={{ padding: 20, paddingTop: 16, gap: 8 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
        <T v="smallStrong">{title}</T>
        {by && (
          <T v="small" color={theme.sub} numberOfLines={1} style={{ flexShrink: 1 }}>
            {by}
          </T>
        )}
      </View>
      <Thread icon={icon} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 16 }}>
        <Side {...from} />
        <Side {...to} right />
      </View>
      {note && (
        <T v="small" color={theme.sub}>
          {note}
        </T>
      )}
    </View>
  );
}

function Side({ title, under, when, ask, right }: Edge & { right?: boolean }) {
  const theme = useTheme();
  const align = { textAlign: right ? 'right' : 'left' } as const;
  return (
    <View style={{ flex: 1 }}>
      <T v="h3" color={ask ? theme.sub : undefined} style={align}>
        {title}
      </T>
      {under && (
        <T v="small" color={theme.sub} style={align}>
          {under}
        </T>
      )}
      {when && (
        <T v="small" style={align}>
          {when}
        </T>
      )}
    </View>
  );
}

const BUTTON = { x: -10, y: -10, width: 20, height: 22 } as const;

/** Нитка між двома ґудзиками, а на ній те, чим їдуть. */
function Thread({ icon }: { icon: IconName }) {
  const theme = useTheme();
  const button = ({ face, edge: side }: { face: string; edge: string }) => (
    <Picture art={sewButton(9, { face, edge: side })} box={BUTTON} width={BUTTON.width} />
  );
  return (
    <View aria-hidden style={{ height: 40, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      {button(theme.patch.yellow)}
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Dash color={theme.dark ? theme.faint : theme.edge} style={{ position: 'absolute', left: 0, right: 0 }} />
        <Token icon={icon} size={34} />
      </View>
      {button(theme.patch.blue)}
    </View>
  );
}

/** Половина, якої на квитку немає: лише крейда і кнопка. */
function Missing({ onAdd }: { onAdd: () => void }) {
  const theme = useTheme();
  const ring = <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderStyle: 'dashed', borderColor: theme.faint }} />;
  return (
    <View style={{ padding: 20, paddingTop: 16, gap: 12 }}>
      <T v="smallStrong">Назад</T>
      <View aria-hidden style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
        {ring}
        <Dash color={theme.faint} width={2} dash={[5, 6]} style={{ flex: 1 }} />
        {ring}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
        <T v="small" color={theme.sub} style={{ flexGrow: 1 }}>
          На цьому квитку лише дорога туди
        </T>
        <Button size="s" kind="secondary" icon="plus" label="Додати квиток назад" onPress={onAdd} />
      </View>
    </View>
  );
}

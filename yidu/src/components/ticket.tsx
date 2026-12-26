import { View, type ViewStyle } from 'react-native';
import type { Stay } from '@/domain/schengen';
import type { Verdict } from '@/domain/travel';
import type { Day } from '@/lib/dates';
import { radius, useTheme } from '@/theme';
import { Amount } from './amount';
import { Barcode } from './barcode';
import { Icon, type IconName } from './icon';
import { Press } from './press';
import { T } from './text';

const NOTCH = 9;
const ICON: Record<Verdict, IconName> = { go: 'check-circle-fill', warn: 'warning-circle-fill', stop: 'x-circle-fill' };
const SHAPE: ViewStyle = { borderRadius: radius.xl, borderCurve: 'continuous', overflow: 'hidden' };

type Props = {
  title: string;
  dates: string;
  /** «через 9 днів» */
  when: string;
  /** «8 днів» */
  length: string;
  state: Verdict;
  /** Відповідь одним рядком: з неї починається відривний корінець. */
  answer: string;
  onPress: () => void;
};

/** Лінія відриву з двома просічками. Просічки вирізані кольором тла під квитком. */
function Tear({ upright }: { upright?: boolean }) {
  const { paper } = useTheme();
  const hole = { position: 'absolute', width: NOTCH * 2, height: NOTCH * 2, borderRadius: NOTCH, backgroundColor: paper } as const;
  const dash = { position: 'absolute', borderStyle: 'dashed', borderColor: paper } as const;
  return upright ? (
    <>
      <View style={[dash, { left: -1, top: NOTCH + 6, bottom: NOTCH + 6, borderLeftWidth: 2 }]} />
      <View style={[hole, { left: -NOTCH, top: -NOTCH }]} />
      <View style={[hole, { left: -NOTCH, bottom: -NOTCH }]} />
    </>
  ) : (
    <>
      <View style={[dash, { left: NOTCH + 6, right: NOTCH + 6, top: -1, borderTopWidth: 2 }]} />
      <View style={[hole, { top: -NOTCH, left: -NOTCH }]} />
      <View style={[hole, { top: -NOTCH, right: -NOTCH }]} />
    </>
  );
}

const spoken = (p: Props) => `${p.title}, ${p.dates}, ${p.length}, ${p.when}. ${p.answer}`;

/** Запланована поїздка це квиток: смуга 180 днів замість штрихкоду і корінець кольору відповіді. */
export function Ticket({ stays, end, ...p }: Props & { /** Дні в Шенгені, які потраплять у 180-денне вікно останнього дня поїздки. */ stays: readonly Stay[]; end: Day }) {
  const theme = useTheme();
  const c = theme.field[p.state];
  return (
    <Press onPress={p.onPress} scale={0.99} accessibilityLabel={spoken(p)} style={SHAPE}>
      <View style={{ backgroundColor: theme.ink, padding: 20, paddingBottom: 24, gap: 20 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
          <View style={{ flex: 1, gap: 4 }}>
            <T v="h1" color={theme.card} numberOfLines={2}>
              {p.title}
            </T>
            <T v="strong" color={theme.card}>
              {p.dates}
            </T>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 6, paddingTop: 4 }}>
            <Amount color={theme.card}>{p.length}</Amount>
            <T v="small" color={theme.card} style={{ opacity: 0.75 }}>
              {p.when}
            </T>
          </View>
        </View>
        <Barcode stays={stays} day={end} now={end} color={theme.card} height={30} />
      </View>
      <View style={{ backgroundColor: c.bg, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 14, minHeight: 56 }}>
        <Tear />
        <Icon name={ICON[p.state]} size={20} color={c.ink} />
        <T v="smallStrong" color={c.ink} style={{ flex: 1 }}>
          {p.answer}
        </T>
        <Icon name="caret-right" size={16} color={c.ink} />
      </View>
    </Press>
  );
}

const SHORT: Record<Verdict, string> = { go: 'можна', warn: 'перевір', stop: 'не можна' };

/** Той самий квиток одним рядком: корінець збоку. */
export function TicketStub(p: Props) {
  const theme = useTheme();
  const c = theme.field[p.state];
  return (
    <Press onPress={p.onPress} scale={0.99} accessibilityLabel={spoken(p)} style={[SHAPE, { flexDirection: 'row' }]}>
      <View style={{ flex: 1, backgroundColor: theme.ink, paddingLeft: 20, paddingRight: 16, paddingVertical: 14, gap: 2, justifyContent: 'center' }}>
        <T v="h2" color={theme.card}>
          {p.title}
        </T>
        <T v="small" color={theme.card}>
          {p.dates}
        </T>
      </View>
      <View style={{ backgroundColor: c.bg, minWidth: 124, paddingLeft: 18, paddingRight: 16, paddingVertical: 14, gap: 2, justifyContent: 'center' }}>
        <Tear upright />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Icon name={ICON[p.state]} size={18} color={c.ink} />
          <T v="strong" color={c.ink}>
            {SHORT[p.state]}
          </T>
        </View>
        <T v="small" color={c.ink}>
          {p.when}
        </T>
      </View>
    </Press>
  );
}

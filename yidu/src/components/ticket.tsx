import { View } from 'react-native';
import { BUS, busArt } from '@/art/icons';
import { sewButton } from '@/art/scene';
import type { CountryCode } from '@/data/countries';
import type { Verdict } from '@/domain/travel';
import { radius, useTheme } from '@/theme';
import { Amount } from './amount';
import { Picture } from './art';
import { Dash } from './dash';
import { Icon, type IconName } from './icon';
import { Land } from './land';
import { Press } from './press';
import { T } from './text';

const NOTCH = 9;
const ICON: Record<Verdict, IconName> = { go: 'check-circle-fill', warn: 'warning-circle-fill', stop: 'x-circle-fill' };

type Props = {
  code: CountryCode;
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
export function Tear({ upright }: { upright?: boolean }) {
  const { paper } = useTheme();
  const hole = { position: 'absolute', width: NOTCH * 2, height: NOTCH * 2, borderRadius: NOTCH, backgroundColor: paper } as const;
  return upright ? (
    <>
      <Dash upright color={paper} width={2} style={{ position: 'absolute', left: -1, top: NOTCH + 6, bottom: NOTCH + 6 }} />
      <View style={[hole, { left: -NOTCH, top: -NOTCH }]} />
      <View style={[hole, { left: -NOTCH, bottom: -NOTCH }]} />
    </>
  ) : (
    <>
      <Dash color={paper} width={2} style={{ position: 'absolute', left: NOTCH + 6, right: NOTCH + 6, top: -1 }} />
      <View style={[hole, { top: -NOTCH, left: -NOTCH }]} />
      <View style={[hole, { top: -NOTCH, right: -NOTCH }]} />
    </>
  );
}

const spoken = (p: Props) => `${p.title}, ${p.dates}, ${p.length}, ${p.when}. ${p.answer}`;

/**
 * Дорога на квитку: нитка від України до країни, на ній автобус.
 * Що ближче виїзд, то ближче він до мети: за місяць до поїздки стоїть удома.
 */
function Route({ near }: { near: number }) {
  const theme = useTheme();
  const button = (color: 'yellow' | 'blue') => (
    <Picture
      art={sewButton(9, { face: theme.patch[color].face, edge: theme.patch[color].edge })}
      box={{ x: -10, y: -10, width: 20, height: 22 }}
      width={20}
    />
  );
  return (
    <View aria-hidden style={{ height: 34, flexDirection: 'row', alignItems: 'center' }}>
      {button('yellow')}
      <View style={{ flex: 1, height: 34, justifyContent: 'center', marginHorizontal: 4 }}>
        <Dash color={theme.dark ? theme.faint : theme.edge} />
        <View style={{ position: 'absolute', left: 0, right: BUS.width, top: 0 }}>
          <View style={{ position: 'absolute', left: `${Math.round(near * 100)}%`, top: -1 }}>
            <Picture art={busArt} box={BUS} width={44} />
          </View>
        </View>
      </View>
      {button('blue')}
    </View>
  );
}

const useTicket = (state: Verdict) => {
  const theme = useTheme();
  const c = theme.field[state];
  return {
    theme,
    c,
    patch: { face: theme.card, edge: theme.dark ? theme.edge : theme.patch.linen.edge, seam: c.ink, radius: radius.xl, plain: true },
  };
};

/** Запланована поїздка це квиток: звідки, куди, коли, і відривний корінець кольору відповіді. */
export function Ticket({ away, ...p }: Props & { /** Скільки днів до виїзду. */ away: number }) {
  const { theme, c, patch } = useTicket(p.state);
  return (
    <Press onPress={p.onPress} accessibilityLabel={spoken(p)} patch={patch} face={{ overflow: 'hidden' }}>
      <View style={{ padding: 20, paddingBottom: 18, gap: 14 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
          <View style={{ flex: 1, gap: 4 }}>
            <T v="h1" numberOfLines={2}>
              {p.title}
            </T>
            <T v="strong">{p.dates}</T>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
              <Amount v="row">{p.length}</Amount>
              <T v="small" color={theme.sub}>
                {p.when}
              </T>
            </View>
          </View>
          <Land code={p.code} size={92} />
        </View>
        <Route near={Math.max(0, Math.min(1, 1 - away / 30))} />
      </View>
      <View
        style={{
          backgroundColor: c.bg,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: 15,
          minHeight: 58,
        }}
      >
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
  const { theme, c, patch } = useTicket(p.state);
  return (
    <Press onPress={p.onPress} accessibilityLabel={spoken(p)} patch={patch} face={{ overflow: 'hidden', flexDirection: 'row' }}>
      <View
        style={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingLeft: 14, paddingRight: 14, paddingVertical: 14, gap: 12 }}
      >
        <Land code={p.code} size={48} />
        <View style={{ flex: 1, gap: 2 }}>
          <T v="h3">{p.title}</T>
          <T v="small" color={theme.sub}>
            {p.dates}
          </T>
        </View>
      </View>
      <View
        style={{
          backgroundColor: c.bg,
          minWidth: 122,
          paddingLeft: 18,
          paddingRight: 14,
          paddingVertical: 14,
          gap: 2,
          justifyContent: 'center',
        }}
      >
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

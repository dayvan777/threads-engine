import { router } from 'expo-router';
import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import type { IconKind } from '@/art/app-icon';
import { AppIcon, SQUIRCLE } from '@/components/app-icon';
import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { Press } from '@/components/press';
import { Sheet } from '@/components/sheet';
import { T } from '@/components/text';
import { APP_ICONS, type AppIconInfo, iconName, readIcon } from '@/data/app-icons';
import type { StyleId } from '@/data/embroidery';
import { ICONS } from '@/lib/app-icon';
import { haptic } from '@/lib/haptics';
import { useWornIcon, wear } from '@/state/app-icon';
import { showToast } from '@/state/overlay';
import { usePlus } from '@/state/plus';
import { useStore } from '@/state/store';
import { useTheme } from '@/theme';
import { HomeScreen } from './home';

const ONLY_IPHONE =
  process.env.EXPO_OS === 'web'
    ? 'Іконка міняється лише на iPhone. Тут її можна приміряти.'
    : 'Expo Go має власну іконку. Змінити її можна у встановленому застосунку.';

/** З якої висоти екрана поміщається повна примірка і під нею весь вибір. */
const ROOMY_FROM = 840;

/** Іконка застосунку. Приміряти можна всі, свою вишивку і ще дві ставити безкоштовно. */
export function IconsSheet() {
  const theme = useTheme();
  const plus = usePlus();
  const embroidery = useStore((s) => s.settings.embroidery);
  const worn = useWornIcon();
  const [tried, setTried] = useState<IconKind | null>(null);
  const [turn, setTurn] = useState(0);
  const { width: full, height } = useWindowDimensions();
  // Шторка на всю ширину телефона, на більших екранах 520 з полями по 24.
  const [width, setWidth] = useState(Math.min(full, 520) - 48);
  const roomy = height >= ROOMY_FROM;
  const kind = tried ?? readIcon(worn).kind;
  const icon = APP_ICONS.find((i) => i.kind === kind)!;
  const name = iconName(kind, embroidery);
  const locked = !icon.free && !plus;

  const pick = (next: IconKind) => {
    if (next === kind) return;
    setTried(next);
    setTurn(turn + 1);
  };
  const put = async () => {
    if (await wear(name)) haptic.sew();
    else showToast('Іконка не змінилася. Спробуй ще раз.');
  };

  return (
    <Sheet title="Іконка" footer={<Footer locked={locked} on={name === worn} onPut={put} />}>
      <View onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))} style={{ gap: 16 }}>
        <HomeScreen width={width} roomy={roomy} kind={kind} embroidery={embroidery} label={icon.title} turn={turn} />
        <View accessibilityLiveRegion="polite">
          <T v="h2">{icon.title}</T>
          <T>{icon.about}</T>
        </View>
        <Grid width={width} chosen={kind} embroidery={embroidery} plus={plus} onPick={pick} />
        {roomy && !plus && (
          <T v="small" color={theme.sub}>
            Замок відкриває «Їду Плюс». Приміряй будь-яку.
          </T>
        )}
      </View>
    </Sheet>
  );
}

function Footer({ locked, on, onPut }: { locked: boolean; on: boolean; onPut: () => void }) {
  const theme = useTheme();
  if (locked)
    return <Button kind="go" icon="lock-simple-fill" label="Відкрити з «Їду Плюс»" onPress={() => router.push('/plus?from=icon')} />;
  const line = { minHeight: 59, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 } as const;
  if (!ICONS)
    return (
      <View style={line}>
        <T color={theme.sub} center style={{ flexShrink: 1 }}>
          {ONLY_IPHONE}
        </T>
      </View>
    );
  if (on)
    return (
      <View style={line} accessibilityLiveRegion="polite">
        <Icon name="check-circle-fill" size={22} color={theme.text.go} />
        <T v="strong">Ця іконка вже стоїть</T>
      </View>
    );
  return <Button icon="check" label="Поставити іконку" feel={false} onPress={onPut} />;
}

const COLUMNS = 4;
const GAP = 12;
/** Обідок вибраної: три точки лінії і три повітря. */
const RIM = 6;
const THICK = 4;
/** Темніший бік кожної іконки: видно, що це нашивка. */
const EDGES: Record<IconKind, string> = {
  letter: '#1746A0',
  klek: '#15592F',
  cloth: '#CDBE9C',
  sunflower: '#114D2A',
  bag: '#AEBBD0',
  road: '#2C0E30',
  bus: '#050A17',
  tea: '#7C1A16',
};

type GridProps = { width: number; chosen: IconKind; embroidery: StyleId; plus: boolean; onPick: (kind: IconKind) => void };

function Grid({ width, chosen, plus, ...rest }: GridProps) {
  const cell = (width - GAP * (COLUMNS - 1)) / COLUMNS;
  return (
    <View
      role="radiogroup"
      accessibilityLabel="Іконка"
      style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: GAP - 0.1, rowGap: 16 }}
    >
      {APP_ICONS.map((icon) => (
        <Tile key={icon.kind} icon={icon} cell={cell} on={icon.kind === chosen} locked={!icon.free && !plus} {...rest} />
      ))}
    </View>
  );
}

function Tile({
  icon,
  cell,
  on,
  locked,
  embroidery,
  onPick,
}: {
  icon: AppIconInfo;
  cell: number;
  on: boolean;
  locked: boolean;
  embroidery: StyleId;
  onPick: (kind: IconKind) => void;
}) {
  const theme = useTheme();
  const size = Math.min(68, Math.floor(cell - RIM * 2));
  const round = size * SQUIRCLE;
  return (
    <View style={{ width: cell, alignItems: 'center', gap: 4 }}>
      <View
        style={{
          padding: RIM - 3,
          borderRadius: round + RIM,
          borderCurve: 'continuous',
          borderWidth: 3,
          borderColor: on ? theme.ink : 'transparent',
        }}
      >
        <Press
          feel="tick"
          onPress={() => onPick(icon.kind)}
          accessibilityRole="radio"
          aria-checked={on}
          accessibilityLabel={locked ? `${icon.title}, у складі «Їду Плюс»` : icon.title}
          patch={{ face: 'transparent', edge: EDGES[icon.kind], seam: 'transparent', radius: round, thick: THICK, plain: true }}
        >
          <AppIcon size={size} kind={icon.kind} embroidery={embroidery} />
        </Press>
        {locked && (
          <View
            style={{
              position: 'absolute',
              right: -3,
              bottom: -3,
              width: 26,
              height: 26,
              borderRadius: 13,
              borderWidth: 2,
              borderColor: theme.paper,
              backgroundColor: theme.patch.yellow.face,
              alignItems: 'center',
              justifyContent: 'center',
              pointerEvents: 'none',
            }}
          >
            <Icon name="lock-simple-fill" size={14} color={theme.patch.yellow.ink} />
          </View>
        )}
      </View>
      <T v={on ? 'smallStrong' : 'small'} color={on ? theme.ink : theme.sub} numberOfLines={1} aria-hidden>
        {icon.title}
      </T>
    </View>
  );
}

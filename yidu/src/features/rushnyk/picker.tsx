import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { rushnyk } from '@/art/rushnyk';
import type { Art } from '@/art/shape';
import { Picture } from '@/components/art';
import { Button, Chip, Chips } from '@/components/button';
import { Section } from '@/components/card';
import { Icon } from '@/components/icon';
import { Press } from '@/components/press';
import { Seam } from '@/components/seam';
import { leave, Sheet } from '@/components/sheet';
import { T } from '@/components/text';
import { REGIONS, type Style, type StyleId, STYLES, styleOf } from '@/data/embroidery';
import { canSew, FIRST, regionStyles } from '@/domain/plus';
import { haptic } from '@/lib/haptics';
import { usePlus } from '@/state/plus';
import { useStore } from '@/state/store';
import { radius, useTheme } from '@/theme';

/** «Звідки твій рід?» Край обирає вишивку рушника. Свій край безкоштовний завжди. */
export function EmbroiderySheet() {
  const theme = useTheme();
  const plus = usePlus();
  const saved = useStore((s) => s.settings);
  const set = useStore((s) => s.set);
  const [region, setRegion] = useState(saved.region);
  const [id, setId] = useState<StyleId>(saved.embroidery);
  // Вишивка, по яку пішли до Плюса: після покупки вона вже на полотні.
  const [wanted, setWanted] = useState<StyleId | null>(null);
  useEffect(() => {
    if (plus && wanted) setId(wanted);
  }, [plus, wanted]);
  const own = regionStyles(region);
  const place = REGIONS.find((r) => r.name === region);
  const style = styleOf(id);
  const others = STYLES.filter((s) => !own.includes(s.id));

  const choose = (name: string) => {
    setRegion(name);
    const [first] = regionStyles(name);
    if (first) setId(first);
  };
  const pick = (next: StyleId) => {
    haptic.tick();
    if (canSew(next, region, plus)) return setId(next);
    setWanted(next);
    router.push(`/plus?from=embroidery&style=${next}`);
  };
  const save = () => {
    set({ region, embroidery: id });
    leave();
  };

  return (
    <Sheet
      title="Звідки твій рід?"
      footer={<Button icon="check" label={region ? 'Вишивати так' : 'Вибери край'} disabled={!region} feel="sew" onPress={save} />}
    >
      <Preview style={style} />
      <View style={{ gap: 4, marginTop: -8 }}>
        <T v="strong">{style.label}</T>
        <T color={theme.sub}>{style.about}</T>
      </View>
      <Chips label="Край">
        {REGIONS.map((r) => (
          <Chip key={r.name} label={r.name} selected={r.name === region} onPress={() => choose(r.name)} />
        ))}
      </Chips>
      {region === 'Крим' && (
        <T color={theme.sub}>
          Орнамент кримських татар, орьнек, має малювати кримськотатарський художник. Поки ми його шукаємо, тобі відкрито всі вишивки.
        </T>
      )}
      {place && !place.own && own.length > 0 && (
        <T color={theme.sub}>{`Окремої теми для краю «${place.name}» ще немає. Це найближчі за мотивами.`}</T>
      )}
      {own.length > 0 && (
        <Section title={own.length > 1 ? 'Вишивки твого краю' : 'Вишивка твого краю'}>
          <Grid styles={own.map(styleOf)} chosen={id} region={region} plus={plus} onPick={pick} />
        </Section>
      )}
      <Section
        title={own.length ? 'Інші краї' : 'Усі вишивки'}
        hint={plus ? undefined : own.length ? 'Відкриває «Їду Плюс». Вишивка твого краю безкоштовна' : undefined}
      >
        <Grid styles={others} chosen={id} region={region} plus={plus} onPick={pick} />
      </Section>
      <T v="small" color={theme.sub}>
        Це наші малюнки за мотивами, а не копії музейних зразків.
      </T>
    </Sheet>
  );
}

const SAMPLE = [
  { id: 'a', code: 'PL', days: 9, label: '' },
  { id: 'c', code: 'PL', days: 2, label: '' },
] as const;

/** Дві смуги рушника: широка за довгу поїздку і вузька за коротку. */
function useBands(style: Style, width: number, count: number): { art: Art[]; height: number } {
  return useMemo(() => {
    if (!width) return { art: [], height: 0 };
    const cell = Math.round((width / (count === 1 ? 40 : 64)) * 10) / 10;
    const { bands, height } = rushnyk(SAMPLE.slice(0, count), style, { width, cell, label: 0, margin: cell * 2 });
    return {
      art: bands.flatMap((b): Art[] => [...b.art, { d: b.daysPath, stroke: b.daysColor, width: Math.max(0.8, cell * 0.42) }]),
      height,
    };
  }, [style, width, count]);
}

/** Шматок рушника з двома смугами: як виглядатиме вишивка. */
export function Preview({ style }: { style: Style }) {
  const [width, setWidth] = useState(0);
  const { art, height } = useBands(style, width, 2);
  return (
    <View
      onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}
      style={{ borderRadius: radius.l, borderCurve: 'continuous', overflow: 'hidden', backgroundColor: style.cloth, minHeight: 150 }}
    >
      {width > 0 && <Picture key={style.id} art={art} box={{ x: 0, y: 0, width, height }} width={width} />}
    </View>
  );
}

function Grid({
  styles,
  chosen,
  region,
  plus,
  onPick,
}: {
  styles: readonly Style[];
  chosen: StyleId;
  region: string | null;
  plus: boolean;
  onPick: (id: StyleId) => void;
}) {
  const [width, setWidth] = useState(0);
  const tile = Math.floor((width - 12) / 2);
  return (
    <View
      role="radiogroup"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}
    >
      {width > 0 &&
        styles.map((s) => (
          <Tile
            key={s.id}
            style={s}
            width={tile}
            on={s.id === chosen}
            locked={!canSew(s.id, region, plus)}
            free={s.id === FIRST}
            onPress={() => onPick(s.id)}
          />
        ))}
    </View>
  );
}

function Tile({
  style,
  width,
  on,
  locked,
  onPress,
}: {
  style: Style;
  width: number;
  on: boolean;
  locked: boolean;
  free: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  const { art, height } = useBands(style, width, 1);
  const { ink, ...cloth } = theme.patch[on ? 'blue' : 'linen'];
  return (
    <Press
      onPress={onPress}
      feel={false}
      accessibilityRole="radio"
      aria-checked={on}
      accessibilityLabel={locked ? `${style.title}, у складі «Їду Плюс»` : style.title}
      style={{ width }}
      patch={{ ...cloth, radius: radius.l, thick: 4, plain: true }}
      face={{ overflow: 'hidden' }}
    >
      <View style={{ height: 92, backgroundColor: style.cloth, overflow: 'hidden', justifyContent: 'center' }}>
        <Picture art={art} box={{ x: 0, y: 0, width, height }} width={width} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, minHeight: 44 }}>
        <T v="smallStrong" color={ink} numberOfLines={1} style={{ flex: 1 }}>
          {style.title}
        </T>
        {locked && <Icon name="lock-simple" size={16} color={theme.sub} />}
        {on && <Icon name="check" size={16} color={ink} />}
      </View>
      {on && <Seam color={cloth.seam} radius={radius.l} inset={4} />}
    </Press>
  );
}

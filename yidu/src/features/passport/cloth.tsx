import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { CountryPatch } from '@/components/land';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Icon } from '@/components/icon';
import { Picture } from '@/components/art';
import { Press } from '@/components/press';
import { CHALK, CLOTH_INK, CLOTH_SUB, clothState, Rushnyk, type RushnykRow } from '@/components/rushnyk';
import { Seam } from '@/components/seam';
import { Stork, storkSize } from '@/components/stork';
import { T } from '@/components/text';
import { crossPath, tile } from '@/art/rushnyk';
import { country } from '@/data/countries';
import { styleOf } from '@/data/embroidery';
import { MOTIFS } from '@/data/motifs';
import type { PassportView, Sewn } from '@/domain/passport';
import { regionStyles } from '@/domain/plus';
import { checkTrip } from '@/domain/travel';
import type { Day } from '@/lib/dates';
import { dateRange, dateRangeSmart, days, relativeDay, roughly } from '@/lib/uk';
import { useStore } from '@/state/store';
import { radius, useLayout, useTheme } from '@/theme';

/** Скільки смуг показуємо одразу: сотні стібків коштують телефону роботи. */
const FIRST = 8;

/** Макет паспорта на великому екрані: сторінка, права колонка і проміжок між ними. */
const PAGE = 1120;
export const SIDE = 420;
export const GAP = 24;

const openTrip = (id: string) => router.push(`/trip?id=${id}`);

export const rowOf = ({ trip, start, end, days: n, open }: Sewn): RushnykRow => {
  const { name } = country(trip.country);
  const dates = open ? `триває з ${dateRange(start, start)}` : roughly(trip.rough, dateRange(start, end));
  return {
    id: trip.id,
    code: trip.country,
    days: n,
    label: `${name}, ${days(n)}`,
    dates,
    spoken: `${name}, ${dates}, ${days(n)}. Відкрити`,
  };
};

/** Рушник поїздок: заплановане накреслено крейдою, прожите вишито. */
export function Cloth({
  view,
  today,
  name,
  onAdd,
  onSearch,
}: {
  view: PassportView;
  today: Day;
  name: string | null;
  onAdd: () => void;
  onSearch: () => void;
}) {
  const theme = useTheme();
  const { content, wide } = useLayout();
  // Перший кадр малюємо за розрахунком сторінки, а точну ширину дає сам макет: порожнього місця не видно.
  const [width, setWidth] = useState(wide ? Math.min(content, PAGE) - SIDE - GAP : content);
  const [all, setAll] = useState(false);
  const settings = useStore((s) => s.settings);
  const style = styleOf(settings.embroidery);
  const shown = all ? view.sewn : view.sewn.slice(0, FIRST);
  const none = view.chalk.length > 0 ? 'минулих поїздок немає' : 'поїздок поки немає';
  return (
    <View style={{ gap: 16 }}>
      <View onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))} style={{ minHeight: 200 }}>
        <Rushnyk
          key={style.id}
          rows={shown.map(rowOf)}
          style={style}
          width={width}
          onOpen={openTrip}
          sew
          top={
            view.chalk.length > 0 && (
              <View style={{ paddingHorizontal: 14, paddingTop: 14, gap: 8 }}>
                {view.chalk.map((t) => (
                  <Chalk key={t.trip.id} plan={t} today={today} />
                ))}
              </View>
            )
          }
        >
          {view.sewn.length === 0 && (
            <View style={{ alignItems: 'center', padding: 24, paddingTop: view.chalk.length ? 8 : 24, gap: 16 }}>
              <Sketch width={width - 80} />
              <Stork size={104} mood="talk" style={{ marginTop: -storkSize(104).height * 0.08 }} />
              <View style={{ gap: 4, alignItems: 'center' }}>
                <T v="h2" center color={CLOTH_INK}>
                  {name ? `${name}: ${none}` : none[0].toUpperCase() + none.slice(1)}
                </T>
                <T color={CLOTH_SUB} center style={{ maxWidth: 300 }}>
                  Перша смуга вишиється з першої поїздки. Додай ті, що були за останні 180 днів, і лічильник покаже точне число.
                </T>
              </View>
              <View style={{ gap: 8, alignItems: 'center' }}>
                <Button icon="plus" label="Додати поїздку" onPress={onAdd} />
                <Button kind="secondary" icon="images" label="Знайти їх у фото" onPress={onSearch} />
              </View>
            </View>
          )}
        </Rushnyk>
      </View>
      {view.sewn.length > FIRST && !all && (
        <Button kind="secondary" label={`Розгорнути рушник, ще ${view.sewn.length - FIRST}`} onPress={() => setAll(true)} />
      )}
      <Card pad={0} style={{ overflow: 'hidden' }}>
        <Press
          row
          onPress={() => router.push('/embroidery')}
          accessibilityLabel={settings.region ? `${style.label}. Змінити вишивку` : 'Звідки твій рід? Вибрати вишивку'}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 }}
        >
          <Swatch id={settings.embroidery} size={52} />
          <View style={{ flex: 1, gap: 2 }}>
            <T v="strong">{settings.region && regionStyles(settings.region).length ? settings.region : 'Звідки твій рід?'}</T>
            <T v="small" color={theme.sub}>
              {settings.region ? style.label : 'Вибери край, і рушник вишиватиметься його візерунком'}
            </T>
          </View>
          <Icon name="caret-right" size={16} color={theme.faint} />
        </Press>
      </Card>
    </View>
  );
}

/** Запланована поїздка: крейдяний контур на полотні. Ґудзик справа каже, чи можна їхати. */
function Chalk({ plan, today }: { plan: Sewn; today: Day }) {
  const travelers = useStore((s) => s.travelers);
  const trips = useStore((s) => s.trips);
  const { start, end, verdict } = checkTrip(plan.trip, { trips, travelers, today });
  const { name } = country(plan.trip.country);
  const dates = dateRangeSmart(start, end, today);
  const answer = verdict.state === 'go' ? 'можна' : verdict.state === 'warn' ? 'перевір' : 'не можна';
  return (
    <Press
      onPress={() => openTrip(plan.trip.id)}
      accessibilityLabel={`${name}, ${dates}, ${days(plan.days)}, ${relativeDay(start, today)}. ${answer}`}
      style={{
        minHeight: 68,
        borderRadius: radius.m,
        paddingHorizontal: 12,
        paddingVertical: 10,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
      }}
    >
      <Seam color={CHALK} radius={radius.m} inset={1} width={1.8} opacity={0.9} />
      <CountryPatch code={plan.trip.country} size={44} empty chalk={CHALK} />
      <View style={{ flex: 1 }}>
        <T v="strong" color={CLOTH_INK}>
          {name}
        </T>
        <T v="small" color={CLOTH_SUB}>
          {`${dates}, ${relativeDay(start, today)}`}
        </T>
      </View>
      <T v="smallStrong" color={clothState[verdict.state]}>
        {answer}
      </T>
    </Press>
  );
}

/** Ескіз майбутнього візерунка крейдою. */
function Sketch({ width }: { width: number }) {
  const cell = 6;
  const cells = Math.floor(width / cell);
  const rows = tile(MOTIFS.rose, cells, 1);
  const height = rows.length * cell;
  return (
    <Picture
      art={[
        { d: crossPath(rows, '#', cell), stroke: CHALK, width: 1.4, opacity: 0.6 },
        { d: crossPath(rows, 'o', cell), stroke: CHALK, width: 1.4, opacity: 0.35 },
      ]}
      box={{ x: 0, y: 0, width: cells * cell, height }}
      width={cells * cell}
    />
  );
}

/** Клаптик вишивки: щоб вибрати на око. */
export function Swatch({ id, size }: { id: Parameters<typeof styleOf>[0]; size: number }) {
  const style = styleOf(id);
  const rows = tile(MOTIFS[style.tall[0]], Math.max(17, MOTIFS[style.tall[0]][0].length), 0);
  const cell = size / (rows[0].length + 2);
  const pad = cell;
  const stroke = Math.max(0.7, cell * 0.5);
  const ground = style.stitching === 'ground';
  const height = Math.min(size, rows.length * cell + pad * 2);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius.s,
        borderCurve: 'continuous',
        overflow: 'hidden',
        backgroundColor: ground ? style.main[0] : style.cloth,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Picture
        art={[
          ...(style.stitching === 'relief'
            ? [{ d: crossPath(rows, '#', cell, pad + 0.6, pad + 0.8), stroke: 'rgba(120,96,52,0.55)', width: stroke }]
            : []),
          { d: crossPath(rows, '#', cell, pad, pad), stroke: ground ? style.cloth : style.main[0], width: stroke },
          { d: crossPath(rows, 'o', cell, pad, pad), stroke: style.second[0], width: stroke },
        ]}
        box={{ x: 0, y: 0, width: size, height }}
        width={size}
        height={height}
      />
    </View>
  );
}

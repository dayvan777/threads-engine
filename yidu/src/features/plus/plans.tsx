import { View } from 'react-native';
import Animated, { FadeInUp, ReduceMotion } from 'react-native-reanimated';
import { Press } from '@/components/press';
import { T } from '@/components/text';
import { Icon } from '@/components/icon';
import { type Offer, perMonth, type PlanId, saving } from '@/domain/shop';
import { radius, useTheme } from '@/theme';

const NAME: Record<PlanId, string> = { year: 'На рік', life: 'Назавжди', month: 'На місяць' };

/** Три однакові картки. Велика лише справжня сума, місячна дрібніша і з позначкою «приблизно». */
export function Plans({
  offers,
  value,
  disabled,
  onChange,
}: {
  offers: readonly Offer[];
  value: PlanId;
  disabled?: boolean;
  onChange: (id: PlanId) => void;
}) {
  const saves = saving(offers);
  const note = (offer: Offer): string => {
    if (offer.id === 'life') return 'Один платіж, без підписки';
    if (offer.id === 'month') return 'Якщо їдеш один раз';
    const month = perMonth(offer);
    return month ? `Приблизно ${month} на місяць` : 'На всі поїздки року';
  };
  return (
    <View role="radiogroup" accessibilityLabel="Яким буде твій Плюс" style={{ gap: 12 }}>
      {offers.map((offer, i) => (
        <Animated.View
          key={offer.id}
          entering={FadeInUp.duration(300)
            .delay(120 + i * 150)
            .reduceMotion(ReduceMotion.System)}
        >
          <Plan
            offer={offer}
            note={note(offer)}
            tag={offer.id === 'year' && saves ? `дешевше на ${saves} %` : undefined}
            on={offer.id === value}
            disabled={disabled}
            onPress={() => onChange(offer.id)}
          />
        </Animated.View>
      ))}
    </View>
  );
}

function Plan({
  offer,
  note,
  tag,
  on,
  disabled,
  onPress,
}: {
  offer: Offer;
  note: string;
  tag?: string;
  on: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  const { ink, ...cloth } = theme.patch[on ? 'blue' : 'linen'];
  const sub = on ? ink : theme.sub;
  return (
    <Press
      onPress={onPress}
      disabled={disabled}
      feel="tick"
      accessibilityRole="radio"
      aria-checked={on}
      accessibilityLabel={[NAME[offer.id], offer.price, tag, note].filter(Boolean).join(', ')}
      patch={{ ...cloth, radius: radius.l, thick: 5, plain: !on }}
      face={{ minHeight: 76, paddingHorizontal: 18, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 14 }}
    >
      <View
        style={{
          width: 26,
          height: 26,
          borderRadius: 13,
          borderWidth: 2.5,
          borderColor: on ? ink : theme.faint,
          backgroundColor: on ? ink : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {on && <Icon name="check" size={15} color={cloth.face} />}
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 8, rowGap: 2 }}>
          <T v="strong" color={ink}>
            {NAME[offer.id]}
          </T>
          {tag && (
            <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.s, backgroundColor: theme.patch.yellow.face }}>
              <T v="metaStrong" color={theme.patch.yellow.ink}>
                {tag}
              </T>
            </View>
          )}
        </View>
        <T v="small" color={sub}>
          {note}
        </T>
      </View>
      <T v="h2" color={ink} style={{ fontVariant: ['tabular-nums'] }}>
        {offer.price}
      </T>
    </Press>
  );
}

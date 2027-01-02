import { useState } from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Amount } from '@/components/amount';
import { IconButton } from '@/components/button';
import { Card, STITCHED } from '@/components/card';
import { Check } from '@/components/check';
import { Icon } from '@/components/icon';
import { TextLink } from '@/components/link';
import { Press } from '@/components/press';
import { useOpen } from '@/components/sheet';
import { T } from '@/components/text';
import { Token } from '@/components/token';
import { article } from '@/data/guide';
import { PAID_NOTE, shop } from '@/data/shops';
import { byTime, type CheckItem, progress, type When } from '@/domain/checklist';
import type { Trip } from '@/domain/travel';
import { haptic } from '@/lib/haptics';
import { useStore } from '@/state/store';
import { HIT, time, useTheme } from '@/theme';
import { thing } from './things';

/** Список саме для цієї поїздки, розкладений за часом. Відкрита група, до якої дійшла черга. */
export function Checklist({ trip, items, checked }: { trip: Trip; items: readonly CheckItem[]; checked: readonly string[] }) {
  const theme = useTheme();
  const groups = byTime(items);
  const { done, total } = progress(items, checked);
  // Далі групи відкриває людина: якби вони згортались самі, рядки стрибали б під пальцем.
  const [open, setOpen] = useState<When[]>(() => {
    const next = groups.find((g) => g.items.some((x) => !checked.includes(x.id)));
    return next ? [next.id] : [];
  });

  const toggle = (item: CheckItem) => {
    const last = !checked.includes(item.id) && done + 1 === total;
    haptic[last ? 'success' : 'tick']();
    useStore.getState().toggleCheck(trip.id, item.id);
  };

  return (
    <Card pad={0} style={{ overflow: 'hidden' }}>
      {groups.map((group, i) => {
        const on = open.includes(group.id);
        return (
          <View key={group.id} style={i > 0 && { borderTopWidth: 1.5, borderTopColor: theme.line }}>
            <GroupHead
              title={group.title}
              {...progress(group.items, checked)}
              open={on}
              onPress={() => setOpen(on ? open.filter((x) => x !== group.id) : [...open, group.id])}
            />
            {on && (
              <View style={{ paddingBottom: 8 }}>
                {group.items.map((item) => (
                  <Item key={item.id} item={item} on={checked.includes(item.id)} onToggle={() => toggle(item)} />
                ))}
              </View>
            )}
          </View>
        );
      })}
    </Card>
  );
}

function GroupHead({
  title,
  done,
  total,
  open,
  onPress,
}: {
  title: string;
  done: number;
  total: number;
  open: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Press
      onPress={onPress}
      feel="tick"
      row
      aria-expanded={open}
      accessibilityLabel={`${title}, ${done} з ${total}`}
      style={{ minHeight: HIT + 16, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 12 }}
    >
      <T v="h3" style={{ flex: 1 }}>
        {title}
      </T>
      {done === total ? <Check on size={24} /> : <Amount v="row">{`${done} з ${total}`}</Amount>}
      <Animated.View
        style={{ transform: [{ rotate: open ? '180deg' : '0deg' }], transitionProperty: 'transform', transitionDuration: time.quick }}
      >
        <Icon name="caret-down" size={18} color={theme.sub} />
      </Animated.View>
    </Press>
  );
}

/** Річ обведено крейдою, поки її немає в торбі. Поклали, і вона пришита. */
function Item({ item, on, onToggle }: { item: CheckItem; on: boolean; onToggle: () => void }) {
  const theme = useTheme();
  const about = article(item.article);
  const open = useOpen();
  const buy = item.shop && !on && shop(item.shop);
  const written = useStore((s) => s.settings.greenCard !== null);
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingRight: 12 }}>
        <Press
          onPress={onToggle}
          feel={false}
          row
          accessibilityRole="checkbox"
          aria-checked={on}
          accessibilityLabel={[item.title, item.alert, item.hint].filter(Boolean).join('. ')}
          style={{
            flex: 1,
            minHeight: HIT + 16,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 14,
            paddingLeft: 20,
            paddingRight: 8,
            paddingVertical: 8,
          }}
        >
          <View>
            <Token {...thing(item.id)} chalk={!on} size={42} />
            {on && (
              <View
                style={{
                  position: 'absolute',
                  right: -7,
                  bottom: -5,
                  borderRadius: 8,
                  backgroundColor: theme.card,
                  padding: 2,
                  paddingBottom: 0,
                }}
              >
                <Check on size={19} />
              </View>
            )}
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <T v="strong" color={on ? theme.sub : theme.ink}>
              {item.title}
            </T>
            {item.alert ? (
              <T v="small" color={theme.text.stop}>
                {item.alert}
              </T>
            ) : (
              item.hint && (
                <T v="small" color={theme.sub}>
                  {item.hint}
                </T>
              )
            )}
          </View>
        </Press>
        {about && <IconButton icon="info" label={`Стаття «${about.title}»`} kind="ghost" onPress={() => open(`/article/${about.id}`)} />}
      </View>
      {item.term && (
        <Press
          onPress={() => open('/green-card')}
          accessibilityLabel={written ? 'Змінити строк Зеленої картки' : 'Записати строк Зеленої картки'}
          style={{ alignSelf: 'flex-start', minHeight: HIT, justifyContent: 'center', marginLeft: 76, marginTop: -6 }}
        >
          <T v="smallStrong" color={theme.text.go} style={STITCHED}>
            {written ? 'Змінити строк' : 'Записати, до якого числа діє'}
          </T>
        </Press>
      )}
      {buy && (
        <View style={{ paddingLeft: 76, paddingRight: 20, paddingBottom: 10 }}>
          <TextLink title={buy.label} url={buy.url} />
          {buy.paid && (
            <T v="meta" color={theme.sub}>
              {PAID_NOTE}
            </T>
          )}
        </View>
      )}
    </View>
  );
}

import { type ReactNode, useState } from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Amount } from '@/components/amount';
import { IconButton } from '@/components/button';
import { Card } from '@/components/card';
import { Icon } from '@/components/icon';
import { Press } from '@/components/press';
import { useOpen } from '@/components/sheet';
import { T } from '@/components/text';
import { article } from '@/data/guide';
import { byTime, type CheckItem, checklistFor, progress, type When } from '@/domain/checklist';
import type { Trip } from '@/domain/travel';
import { haptic } from '@/lib/haptics';
import { useStore } from '@/state/store';
import { HIT, radius, time, useTheme } from '@/theme';

const none: string[] = [];

/** Список саме для цієї поїздки, розкладений за часом. Відкрита група, до якої дійшла черга. */
export function Checklist({ trip, head }: { trip: Trip; head?: ReactNode }) {
  const theme = useTheme();
  const travelers = useStore((s) => s.travelers);
  const checked = useStore((s) => s.checks[trip.id] ?? none);
  const items = checklistFor(trip, travelers.filter((t) => trip.travelerIds.includes(t.id)));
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
      {head}
      <View style={{ paddingHorizontal: 20, paddingTop: head ? 4 : 20, paddingBottom: 20, gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 12 }} accessibilityLiveRegion="polite">
          <T v="smallStrong" style={{ flex: 1 }}>
            {done === total ? 'Усе зібрано' : 'Зібрано'}
          </T>
          <T v="smallStrong" style={{ fontVariant: ['tabular-nums'] }}>{`${done} з ${total}`}</T>
        </View>
        <View style={{ height: 8, borderRadius: radius.full, backgroundColor: theme.fillStrong, overflow: 'hidden' }}>
          <Animated.View
            style={{
              height: 8,
              borderRadius: radius.full,
              backgroundColor: theme.ink,
              transformOrigin: 'left',
              transform: [{ scaleX: total ? done / total : 0 }],
              transitionProperty: 'transform',
              transitionDuration: time.base,
              transitionTimingFunction: 'ease-out',
            }}
          />
        </View>
      </View>
      {groups.map((group) => {
        const on = open.includes(group.id);
        const count = progress(group.items, checked);
        return (
          <View key={group.id}>
            <GroupHead title={group.title} {...count} open={on} onPress={() => setOpen(on ? open.filter((x) => x !== group.id) : [...open, group.id])} />
            {on && group.items.map((item) => <Item key={item.id} item={item} on={checked.includes(item.id)} onToggle={() => toggle(item)} />)}
          </View>
        );
      })}
    </Card>
  );
}

function GroupHead({ title, done, total, open, onPress }: { title: string; done: number; total: number; open: boolean; onPress: () => void }) {
  const theme = useTheme();
  const ready = done === total;
  return (
    <Press
      onPress={onPress}
      feel="tick"
      row
      aria-expanded={open}
      accessibilityLabel={`${title}, ${done} з ${total}`}
      style={{ minHeight: HIT + 12, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 12, borderTopWidth: 1, borderTopColor: theme.line }}
    >
      <T v="h3" style={{ flex: 1 }}>
        {title}
      </T>
      {ready ? (
        <Icon name="check-circle-fill" size={22} color={theme.dot.go} />
      ) : (
        <Amount v="row">{`${done} з ${total}`}</Amount>
      )}
      <Animated.View style={{ transform: [{ rotate: open ? '180deg' : '0deg' }], transitionProperty: 'transform', transitionDuration: time.quick }}>
        <Icon name="caret-down" size={18} color={theme.sub} />
      </Animated.View>
    </Press>
  );
}

function Item({ item, on, onToggle }: { item: CheckItem; on: boolean; onToggle: () => void }) {
  const theme = useTheme();
  const about = article(item.article);
  const open = useOpen();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingRight: 12 }}>
      <Press
        onPress={onToggle}
        feel={false}
        row
        accessibilityRole="checkbox"
        aria-checked={on}
        accessibilityLabel={[item.title, item.alert, item.hint].filter(Boolean).join('. ')}
        style={{ flex: 1, minHeight: HIT + 12, flexDirection: 'row', alignItems: 'center', gap: 14, paddingLeft: 20, paddingRight: 12, paddingVertical: 10 }}
      >
        <Animated.View
          style={{
            width: 26,
            height: 26,
            borderRadius: radius.s,
            borderCurve: 'continuous',
            borderWidth: 2,
            borderColor: on ? theme.ink : theme.faint,
            backgroundColor: on ? theme.ink : theme.card,
            alignItems: 'center',
            justifyContent: 'center',
            transitionProperty: ['backgroundColor', 'borderColor'],
            transitionDuration: time.tap,
          }}
        >
          {on && <Icon name="check" size={16} color={theme.card} />}
        </Animated.View>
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
      {about && (
        <IconButton icon="info" label={`Стаття «${about.title}»`} bg="transparent" color={theme.sub} onPress={() => open(`/article/${about.id}`)} />
      )}
    </View>
  );
}

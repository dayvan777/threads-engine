import { ScrollView, View } from 'react-native';
import { Press } from '@/components/press';
import { T } from '@/components/text';
import { sayShort } from '@/domain/say';
import { overview } from '@/domain/travel';
import type { Day } from '@/lib/dates';
import { useStore } from '@/state/store';
import { type FieldColors, HIT, radius, RING, useTheme } from '@/theme';

/** Родина одним рядком: у кожного видно, скільки днів лишилось. */
export function People({ colors, today }: { colors: FieldColors; today: Day }) {
  const tag = useTheme().patch.navy;
  const travelers = useStore((s) => s.travelers);
  const trips = useStore((s) => s.trips);
  const activeId = useStore((s) => s.activeId);
  const setActive = useStore((s) => s.setActive);
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ flex: 1, flexGrow: 1, margin: -RING }}
      contentContainerStyle={{ gap: 8, padding: RING, alignItems: 'center' }}
      accessibilityRole="tablist"
    >
      {travelers.map((person) => {
        const on = person.id === activeId;
        const o = overview(trips, person, today, today);
        const count = o.over > 0 ? `−${o.over}` : String(o.days);
        return (
          <Press
            key={person.id}
            feel="tick"
            onPress={() => setActive(person.id)}
            accessibilityRole="tab"
            aria-selected={on}
            accessibilityLabel={`${person.name}: ${sayShort(o)}`}
            patch={{
              face: on ? tag.face : colors.chip,
              edge: on ? tag.edge : colors.chipEdge,
              seam: on ? tag.seam : colors.ink,
              radius: radius.m,
              thick: 4,
              inset: 4,
              plain: !on,
            }}
            face={{ height: HIT - 4, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 8 }}
          >
            <T v="smallStrong" color={on ? tag.ink : colors.ink} maxFontSizeMultiplier={1.2}>
              {person.name}
            </T>
            {!on && (
              <T v="small" color={colors.ink} maxFontSizeMultiplier={1.2} style={{ fontVariant: ['tabular-nums'] }}>
                {count}
              </T>
            )}
          </Press>
        );
      })}
      <View style={{ width: 4 }} />
    </ScrollView>
  );
}

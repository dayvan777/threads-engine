import { View } from 'react-native';
import { Amount } from '@/components/amount';
import { Icon } from '@/components/icon';
import { Press } from '@/components/press';
import { Node, Rail } from '@/components/rail';
import { T } from '@/components/text';
import { country } from '@/data/countries';
import type { Crossing } from '@/data/crossings';
import { hoursNote, isFaded, isOpen, levelOf, type Line } from '@/domain/queues';
import { current } from '@/lib/a11y';
import { duration, plural } from '@/lib/uk';
import { radius, useTheme } from '@/theme';
import { sourceLine } from './use-lines';

/** Кордон як лінія метро: з півночі на південь, кожна станція це пункт пропуску. */
export function MetroLine({
  lines,
  now,
  best,
  selected,
  onSelect,
}: {
  lines: Line[];
  now: number;
  /** Сюди зараз найшвидше: станція на лінії найбільша. */
  best?: string;
  selected?: string;
  onSelect: (crossing: Crossing) => void;
}) {
  const theme = useTheme();
  return (
    <View>
      {lines.map((line, i) => {
        const { crossing: c } = line;
        const zone = i === 0 || lines[i - 1].crossing.country !== c.country;
        const count = lines.filter((l) => l.crossing.country === c.country).length;
        return (
          <View key={c.id}>
            {zone && (
              <View style={{ flexDirection: 'row' }}>
                <Rail up={i > 0} down={i > 0} />
                <View style={{ flex: 1, paddingTop: i > 0 ? 28 : 0, paddingBottom: 8, paddingLeft: 12, gap: 2 }}>
                  <T v="h2">{country(c.country).name}</T>
                  <T v="small" color={theme.sub}>
                    {`${count} ${plural(count, 'пункт', 'пункти', 'пунктів')}${c.country === 'MD' ? ', поза ЄС' : ''}`}
                  </T>
                </View>
              </View>
            )}
            <Station line={line} now={now} main={c.id === best} first={i === 0} last={i === lines.length - 1} selected={c.id === selected} onPress={() => onSelect(c)} />
          </View>
        );
      })}
    </View>
  );
}

type StationProps = { line: Line; now: number; main: boolean; first: boolean; last: boolean; selected: boolean; onPress: () => void };

function Station({ line, now, main, first, last, selected, onPress }: StationProps) {
  const theme = useTheme();
  const { crossing: c, reading } = line;
  const open = isOpen(c, now);
  const note = hoursNote(c, now);
  const faded = reading !== null && isFaded(reading, now);
  const source = reading && reading.source !== 'sample' ? sourceLine(reading, now) : null;
  const wait = reading ? duration(reading.minutes) : null;
  return (
    <Press
      onPress={onPress}
      accessibilityLabel={[`${c.ua} – ${c.foreign}`, main && 'зараз найшвидше', wait ?? (open && 'черга невідома'), source, note].filter(Boolean).join(', ')}
      {...current(selected)}
      scale={0.99}
      style={{ flexDirection: 'row', minHeight: 64, borderRadius: radius.m }}
    >
      <Rail up={!first} down={!last}>
        <Node color={reading ? theme.dot[levelOf(reading.minutes)] : undefined} faded={faded} main={main} />
      </Rail>
      <View
        style={{
          flex: 1,
          marginLeft: 4,
          paddingHorizontal: 8,
          paddingVertical: 10,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          borderRadius: radius.m,
          backgroundColor: selected ? theme.fillStrong : undefined,
        }}
      >
        <View style={{ flex: 1 }}>
          <T v="strong" color={open ? theme.ink : theme.sub}>
            {c.ua}
          </T>
          <T v="small" color={theme.sub}>
            {note ? `${c.foreign}, ${note}` : c.foreign}
          </T>
        </View>
        {wait && (
          <View style={{ alignItems: 'flex-end' }}>
            <Amount v="row" steady color={faded ? theme.sub : theme.ink}>
              {wait}
            </Amount>
            {source && (
              <T v="meta" color={theme.sub}>
                {source}
              </T>
            )}
          </View>
        )}
        <Icon name="caret-right" size={14} color={theme.faint} />
      </View>
    </Press>
  );
}

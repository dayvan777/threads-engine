import { View } from 'react-native';
import { Amount } from '@/components/amount';
import { Card } from '@/components/card';
import { Icon } from '@/components/icon';
import { CountryPatch } from '@/components/land';
import { Press } from '@/components/press';
import { Node, Rail } from '@/components/rail';
import { T } from '@/components/text';
import { country } from '@/data/countries';
import type { Crossing } from '@/data/crossings';
import { hoursNote, isFaded, isOpen, levelOf, type Line } from '@/domain/queues';
import { current } from '@/lib/a11y';
import { duration, plural } from '@/lib/uk';
import { useTheme } from '@/theme';
import { sourceLine } from './use-lines';

type Props = {
  lines: Line[];
  now: number;
  /** Сюди зараз найшвидше: ґудзик на дорозі найбільший. */
  best?: string;
  selected?: string;
  onSelect: (crossing: Crossing) => void;
};

/** Дорога вздовж кордону з півночі на південь: клапоть на кожну країну, ґудзик на кожен пункт. */
export function BorderRoad({ lines, ...rest }: Props) {
  const zones = [...new Set(lines.map((l) => l.crossing.country))];
  return (
    <View style={{ gap: 16 }}>
      {zones.map((code) => (
        <Zone key={code} lines={lines.filter((l) => l.crossing.country === code)} {...rest} />
      ))}
    </View>
  );
}

function Zone({ lines, now, best, selected, onSelect }: Props) {
  const theme = useTheme();
  const { code, name } = country(lines[0].crossing.country);
  const count = lines.length;
  return (
    <Card pad={0} style={{ overflow: 'hidden', paddingBottom: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 10 }}>
        <CountryPatch code={code} size={48} />
        <View style={{ flex: 1 }}>
          <T v="h2">{name}</T>
          <T v="small" color={theme.sub}>
            {`${count} ${plural(count, 'пункт', 'пункти', 'пунктів')}${code === 'MD' ? ', поза ЄС' : ''}`}
          </T>
        </View>
      </View>
      {lines.map((line, i) => (
        <Station
          key={line.crossing.id}
          line={line}
          now={now}
          main={line.crossing.id === best}
          first={i === 0}
          last={i === count - 1}
          selected={line.crossing.id === selected}
          onPress={() => onSelect(line.crossing)}
        />
      ))}
    </Card>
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
      accessibilityLabel={[`${c.ua} – ${c.foreign}`, main && 'зараз найшвидше', wait ?? (open && 'черга невідома'), source, note]
        .filter(Boolean)
        .join(', ')}
      {...current(selected)}
      row
      style={{
        flexDirection: 'row',
        minHeight: 64,
        paddingLeft: 20,
        paddingRight: 16,
        gap: 12,
        backgroundColor: selected ? theme.fill : undefined,
      }}
    >
      <Rail up={!first} down={!last}>
        <Node state={reading ? levelOf(reading.minutes) : undefined} faded={faded} main={main} />
      </Rail>
      <View style={{ flex: 1, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <T v="strong" color={open ? theme.ink : theme.sub}>
            {c.ua}
          </T>
          <T v="small" color={theme.sub}>
            {note ? `${c.foreign}, ${note}` : c.foreign}
          </T>
        </View>
        {wait && (
          <View style={{ alignItems: 'flex-end', maxWidth: '48%' }}>
            <Amount v="row" steady color={faded ? theme.sub : theme.ink}>
              {wait}
            </Amount>
            {source && (
              <T v="meta" color={theme.sub} style={{ textAlign: 'right' }}>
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

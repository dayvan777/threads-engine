import { useEffect, useRef, useState } from 'react';
import { Keyboard, type TextInputInstance, View } from 'react-native';
import { COUNTRIES, country, type CountryCode, isSchengen } from '@/data/countries';
import type { Transport, Traveler } from '@/domain/travel';
import { useStore } from '@/state/store';
import { useTheme } from '@/theme';
import { Chip, ChipRow, Chips } from './button';
import { List, Row } from './card';
import { Input } from './controls';
import type { IconName } from './icon';
import { Land } from './land';
import { useLift } from './scroll';
import { T } from './text';

const POPULAR: CountryCode[] = ['PL', 'RO', 'HU', 'SK', 'DE', 'CZ', 'MD'];

/** Країна: спершу ті, де вже були, потім популярні, решта через пошук. */
export function CountryPicker({
  value,
  onChange,
  row,
  schengen,
}: {
  value: CountryCode | null;
  onChange: (code: CountryCode) => void;
  /** Один рядок, який гортається вбік: економить висоту. */
  row?: boolean;
  /** Лише країни, де дні рахуються. */
  schengen?: boolean;
}) {
  const trips = useStore((s) => s.trips);
  const [open, setOpen] = useState(false);

  const fits = (code: CountryCode) => !schengen || isSchengen(code);
  const recent = [...trips].sort((a, b) => (a.start < b.start ? 1 : -1)).map((t) => t.country);
  const short = [...new Set([...recent.slice(0, 6), ...POPULAR])].filter(fits).slice(0, 7);
  const chips = value && !short.includes(value) ? [value, ...short.slice(0, 6)] : short;
  const choose = (code: CountryCode) => {
    onChange(code);
    setOpen(false);
  };

  const items = [
    ...chips.map((code) => (
      <Chip
        key={code}
        lead={<Land code={code} size={22} color={code === value ? 'white' : undefined} />}
        label={country(code).name}
        selected={code === value}
        onPress={() => choose(code)}
      />
    )),
    <Chip key="other" opens icon="magnifying-glass" label="Інша" selected={open} onPress={() => setOpen(!open)} />,
  ];

  return (
    <View style={{ gap: 12 }}>
      {row ? <ChipRow label="Країна">{items}</ChipRow> : <Chips label="Країна">{items}</Chips>}
      {open && <CountrySearch value={value} fits={fits} note={!schengen} onChange={choose} />}
    </View>
  );
}

type SearchProps = {
  value: CountryCode | null;
  fits: (code: CountryCode) => boolean;
  note: boolean;
  onChange: (code: CountryCode) => void;
};

/** Пошук стає вгорі екрана: знайдене видно під полем, а не під клавіатурою. */
function CountrySearch({ value, fits, note, onChange }: SearchProps) {
  const theme = useTheme();
  const [query, setQuery] = useState('');
  const field = useRef<TextInputInstance>(null);
  const { part, lift } = useLift();
  useEffect(() => {
    lift();
    // Клавіатура, виїжджаючи, сама пересуває поле, тож ставимо його на місце ще раз.
    const shown = Keyboard.addListener('keyboardDidShow', () => {
      if (field.current?.isFocused()) lift();
    });
    return () => shown.remove();
  }, []);

  const needle = query.trim().toLocaleLowerCase('uk');
  const found = COUNTRIES.filter((c) => fits(c.code) && c.name.toLocaleLowerCase('uk').includes(needle)).slice(0, needle ? 8 : 40);
  return (
    <View ref={part} style={{ gap: 12 }}>
      <Input
        ref={field}
        label="Знайти країну"
        value={query}
        onChangeText={setQuery}
        autoFocus
        autoCorrect={false}
        returnKeyType="search"
        placeholder="Наприклад, Португалія"
      />
      {found.length === 0 ? (
        <T color={theme.sub}>{`Не знайшли «${query}». Перевір назву або вибери сусідню країну.`}</T>
      ) : (
        <List>
          {found.map((c) => (
            <Row
              key={c.code}
              title={c.name}
              value={note ? (c.schengen ? 'Шенген' : 'не Шенген') : undefined}
              selected={c.code === value}
              onPress={() => onChange(c.code)}
            />
          ))}
        </List>
      )}
    </View>
  );
}

/** Хто їде. Щонайменше одна людина завжди вибрана. */
export function PeoplePicker({ people, value, onChange }: { people: Traveler[]; value: string[]; onChange: (ids: string[]) => void }) {
  return (
    <Chips multi label="Хто їде">
      {people.map((p) => {
        const on = value.includes(p.id);
        return (
          <Chip
            key={p.id}
            multi
            label={p.name}
            selected={on}
            onPress={() => {
              const next = on ? value.filter((id) => id !== p.id) : [...value, p.id];
              if (next.length > 0) onChange(next);
            }}
          />
        );
      })}
    </Chips>
  );
}

export const TRANSPORT: Record<Transport, { label: string; icon: IconName }> = {
  bus: { label: 'Автобус', icon: 'bus' },
  car: { label: 'Авто', icon: 'car' },
  foot: { label: 'Пішки', icon: 'person-simple-walk' },
  train: { label: 'Поїзд', icon: 'train' },
  plane: { label: 'Літак', icon: 'airplane-tilt' },
};

export function TransportPicker({ value, onChange }: { value: Transport | undefined; onChange: (t: Transport) => void }) {
  return (
    <Chips label="Чим їдеш">
      {(Object.keys(TRANSPORT) as Transport[]).map((t) => (
        <Chip key={t} icon={TRANSPORT[t].icon} label={TRANSPORT[t].label} selected={t === value} onPress={() => onChange(t)} />
      ))}
    </Chips>
  );
}

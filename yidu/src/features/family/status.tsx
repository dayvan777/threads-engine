import { useState } from 'react';
import { View } from 'react-native';
import { Field } from '@/components/controls';
import { DateInput } from '@/components/date-input';
import type { IconName } from '@/components/icon';
import { CountryPicker } from '@/components/pickers';
import { Press } from '@/components/press';
import { T } from '@/components/text';
import { type Spool, Token } from '@/components/token';
import { country, isSchengen } from '@/data/countries';
import type { Status } from '@/domain/travel';
import { type ISODate, toDay } from '@/lib/dates';
import { capitalize, dayMonthYear } from '@/lib/uk';
import { radius, useTheme } from '@/theme';

type Permit = Exclude<Status, { kind: 'visaFree' }>;

type Kind = { kind: Status['kind']; title: string; text: string; icon: IconName; color: Spool };
const KINDS: Kind[] = [
  { kind: 'visaFree', title: 'Безвіз', text: 'Біометричний паспорт. Дні рахуються в усьому Шенгені.', icon: 'identification-card-fill', color: 'red' },
  { kind: 'protection', title: 'Тимчасовий захист', text: 'Є зараз або закінчився недавно. У країні захисту дні не рахуються.', icon: 'shield-check-fill', color: 'plum' },
  { kind: 'residence', title: 'Посвідка або віза D', text: 'Діє зараз або закінчилась недавно. У країні документа дні не рахуються.', icon: 'house-fill', color: 'orange' },
];
export const kindOf = (status: Status): Kind => KINDS.find((k) => k.kind === status.kind)!;

/** Три картки замість трьох слів: з них одразу ясно, котра твоя. */
export function KindCards({ value, onChange }: { value: Status; onChange: (status: Status) => void }) {
  const theme = useTheme();
  const choose = useStatusKind(value, onChange);
  return (
    <View role="radiogroup" accessibilityLabel="Підстава для перебування" style={{ gap: 12 }}>
      {KINDS.map((k) => {
        const on = k.kind === value.kind;
        const { ink, ...cloth } = theme.patch[on ? 'blue' : 'linen'];
        return (
          <Press
            key={k.kind}
            feel="tick"
            accessibilityRole="radio"
            accessibilityLabel={`${k.title}. ${k.text}`}
            aria-checked={on}
            onPress={() => choose(k.kind)}
            patch={{ ...cloth, radius: radius.xl, inset: 6 }}
            face={{ padding: 18, flexDirection: 'row', gap: 16, alignItems: 'center' }}
          >
            <Token icon={k.icon} color={k.color} size={48} />
            <View style={{ flex: 1, gap: 2 }}>
              <T v="h3" color={ink}>
                {k.title}
              </T>
              <T v="small" color={on ? ink : theme.sub}>
                {k.text}
              </T>
            </View>
          </Press>
        );
      })}
    </View>
  );
}

function statusHint(status: Status): string {
  if (status.kind === 'visaFree') return 'Захист або посвідка вже закінчились? Вибери їх і вкажи останній день: до нього дні не рахувались.';
  const place = country(status.country);
  if (!isSchengen(status.country)) return `${place.name} не в Шенгені, тому на лічильник цей статус не впливає.`;
  const day = (iso: ISODate) => dayMonthYear(toDay(iso));
  // Поки кінець стоїть раніше за початок, строку ще немає: про це каже помилка над полем.
  const { since, until } = status.since && status.until && status.until < status.since ? {} : status;
  const term = `${since ? ` з ${day(since)}` : ''}${until ? ` до ${day(until)}` : ''}`;
  return `${capitalize(place.in)} дні не рахуються${term}. Решта днів у Шенгені йде в ліміт 90/180.`;
}

/**
 * Вибір підстави пам'ятає країну і строк документа: випадковий дотик до «Безвізу» нічого не губить.
 * Повертає, що записати, коли вибрали іншу підставу.
 */
function useStatusKind(value: Status, onChange: (status: Status) => void) {
  const [permit, setPermit] = useState<Permit>(value.kind === 'visaFree' ? { kind: 'protection', country: 'PL' } : value);
  return (kind: Status['kind']) => {
    if (value.kind !== 'visaFree') setPermit(value);
    onChange(kind === 'visaFree' ? { kind } : { ...(value.kind === 'visaFree' ? permit : value), kind });
  };
}

/** Країна і строк захисту чи посвідки. */
export function PermitFields({ value, onChange }: { value: Permit; onChange: (status: Status) => void }) {
  const theme = useTheme();
  const paper = value.kind === 'protection' ? 'Захист' : 'Документ';
  const set = (term: Pick<Permit, 'since' | 'until'>) => {
    const { since, until } = { ...value, ...term };
    onChange({ kind: value.kind, country: value.country, ...(since && { since }), ...(until && { until }) });
  };
  return (
    <>
      <Field label={value.kind === 'protection' ? 'Країна захисту' : 'Країна, яка видала документ'}>
        <CountryPicker value={value.country} onChange={(code) => onChange({ ...value, country: code })} />
      </Field>
      <View style={{ gap: 8 }}>
        {/* Помилка над одним полем не має розсунути пару: самі поля лишаються в один ряд. */}
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <DateInput label={`${paper} діє з`} value={value.since} onChange={(since) => set({ since })} />
          </View>
          <View style={{ flex: 1 }}>
            <DateInput
              label={`${paper} діє до`}
              value={value.until}
              onChange={(until) => set({ until })}
              check={(until) => (value.since && until < value.since ? 'Кінець раніше за початок. Перевір обидві дати.' : null)}
            />
          </View>
        </View>
        <T v="small" color={theme.sub}>
          {"Необов'язково. Дні поза цим строком рахуються, як за безвізом."}
        </T>
      </View>
    </>
  );
}

/** На якій підставі людина в Європі: від цього залежить, які дні рахуються. */
export function StatusPicker({ value, onChange }: { value: Status; onChange: (status: Status) => void }) {
  return (
    <View style={{ gap: 24 }}>
      <Field label="Підстава для перебування" hint={statusHint(value)}>
        <KindCards value={value} onChange={onChange} />
      </Field>
      {value.kind !== 'visaFree' && <PermitFields value={value} onChange={onChange} />}
    </View>
  );
}

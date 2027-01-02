import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { Button } from '@/components/button';
import { List, Row } from '@/components/card';
import { Toggle } from '@/components/controls';
import { DateInput } from '@/components/date-input';
import { DaysAnswer } from '@/components/days-answer';
import { CheckedInput, Form, useForm } from '@/components/form';
import { Restored } from '@/components/restored';
import { leave, Sheet } from '@/components/sheet';
import { T } from '@/components/text';
import { Token } from '@/components/token';
import type { Passport, Traveler } from '@/domain/travel';
import { overview, tripsOf } from '@/domain/travel';
import { sayAnswer } from '@/domain/say';
import { addMonths, toDay } from '@/lib/dates';
import { haptic } from '@/lib/haptics';
import { newId } from '@/lib/id';
import { dayMonthYear, plural } from '@/lib/uk';
import { useDraft } from '@/state/drafts';
import { useToday } from '@/state/hooks';
import { askConfirm, showToast } from '@/state/overlay';
import { useStore } from '@/state/store';
import { useTheme } from '@/theme';
import { kindOf, StatusPicker } from './status';

/** Людина: ім'я, статус і строки паспорта. Номер паспорта застосунку не потрібен. */
export function TravelerSheet() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const theme = useTheme();
  const today = useToday();
  const person = useStore((s) => s.travelers.find((t) => t.id === id));
  const count = useStore((s) => s.travelers.length);
  const trips = useStore((s) => s.trips);

  const fields = useForm();
  const form = useDraft(
    'person',
    {
      name: person?.name ?? '',
      child: person?.child ?? false,
      status: person?.status ?? { kind: 'visaFree' },
      earlier: person?.earlier ?? [],
      passport: person?.passport ?? {},
    },
    !person,
  );
  const { name, child, status, earlier = [], passport } = form.value;
  const papers = { status, ...(earlier.length > 0 && { earlier }), passport };

  const save = () => {
    if (!fields.valid()) return;
    const next: Traveler = { id: person?.id ?? newId(), name: name.trim(), child, ...papers };
    const store = useStore.getState();
    store.saveTraveler(next);
    haptic.success();
    form.done();
    if (!person) store.setActive(next.id);
    leave();
    showToast(person ? 'Зміни збережено' : `Додано: ${next.name}`);
  };

  const remove = () => {
    if (!person) return;
    const own = tripsOf(trips, person).length;
    askConfirm({
      title: `Видалити «${person.name}»?`,
      message: own
        ? `Разом із записом зникне лічильник і ${own} ${plural(own, 'поїздка', 'поїздки', 'поїздок')} цієї людини. Повернути їх не можна.`
        : 'Лічильник цієї людини зникне. Повернути його не можна.',
      action: `Видалити «${person.name}»`,
      onConfirm: () => {
        leave();
        useStore.getState().removeTraveler(person.id);
      },
    });
  };

  const setPassport = (next: Partial<Passport>) => {
    const { issued, expires } = { ...passport, ...next };
    form.patch({ passport: { ...(issued && { issued }), ...(expires && { expires }) } });
  };
  const expires = passport.expires ? toDay(passport.expires) : null;
  const last = expires === null ? null : addMonths(expires, -3);

  // Число рахується з того, що в полях: видно, що змінить інша підстава чи новий паспорт.
  const o = person && overview(trips, { ...person, earlier: undefined, child, ...papers }, today, today);
  const basis = kindOf(status);

  return (
    <Sheet
      title={person ? person.name : 'Нова людина'}
      answer={
        o && {
          colors: theme.field[o.state],
          content: (
            <DaysAnswer
              state={o.state}
              {...sayAnswer(o, today, today)}
              aside={<Token icon={basis.icon} color={basis.color} size={104} style={{ transform: [{ rotate: '7deg' }] }} />}
            />
          ),
        }
      }
      footer={<Button icon="check" label={person ? 'Зберегти зміни' : 'Додати людину'} onPress={save} />}
    >
      <Form form={fields}>
        {form.restored && <Restored onClear={form.clear} />}
        <CheckedInput
          label="Ім'я"
          value={name}
          maxLength={24}
          autoFocus={!person && !form.restored}
          autoCapitalize="words"
          autoCorrect={false}
          placeholder="Наприклад, Оля"
          check={(text) => (text.trim() === '' ? "Напиши ім'я, щоб розрізняти лічильники." : null)}
          onChangeText={(text) => form.patch({ name: text })}
        />
        <List>
          <Toggle
            icon="baby-fill"
            tone="yellow"
            title="Дитина до 18 років"
            subtitle="Додамо документи для виїзду дитини"
            value={child}
            onChange={(next) => form.patch({ child: next })}
          />
        </List>
        {/* Поля дат тримають набраний текст у собі, тому після «Почати заново» створюються наново. */}
        <View key={form.restored ? 'left' : 'new'} style={{ gap: 24 }}>
          <StatusPicker
            value={status}
            onChange={(next) => form.patch({ status: next })}
            earlier={earlier}
            onEarlier={(next) => form.patch({ earlier: next })}
          />
          <View style={{ gap: 16 }}>
            <View style={{ gap: 2 }}>
              <T v="h2">Закордонний паспорт</T>
              <T v="small" color={theme.sub}>
                Лише строки дії. Номер не потрібен, і ми його не питаємо.
              </T>
            </View>
            <DateInput
              label="Діє до"
              value={passport.expires}
              onChange={(next) => setPassport({ expires: next })}
              hint={
                expires === null || last === null
                  ? undefined
                  : expires < today
                    ? 'Цей паспорт уже недійсний. Для поїздки потрібен новий.'
                    : last < today
                      ? 'До Шенгену за безвізом з ним уже не можна.'
                      : `З поїздки за безвізом треба повернутись до ${dayMonthYear(last)}.`
              }
            />
            <DateInput
              label="Виданий"
              value={passport.issued}
              onChange={(issued) => setPassport({ issued })}
              hint="На день в'їзду паспорту має бути менше 10 років."
              check={(iso) => (toDay(iso) > today ? 'Дата видачі ще не настала. Перевір рік.' : null)}
            />
          </View>
        </View>
        {person && count > 1 && (
          <List>
            <Row icon="trash" title={`Видалити «${person.name}»`} danger onPress={remove} />
          </List>
        )}
      </Form>
    </Sheet>
  );
}

import { useState } from 'react';
import { formatDateInput, isoToInput, parseDateInput } from '@/lib/date-input';
import type { ISODate } from '@/lib/dates';
import { CheckedInput } from './form';

/** Дата, яку швидше надрукувати, ніж гортати. Порожнє поле означає, що її не вказали. */
export function DateInput({
  label,
  spoken,
  value,
  onChange,
  hint,
  check,
  required,
}: {
  label: string;
  /** Повна назва для VoiceOver, коли на екрані досить короткої. */
  spoken?: string;
  value: ISODate | undefined;
  onChange: (value: ISODate | undefined) => void;
  hint?: string;
  /** Чому ця дата не підходить. null: підходить. */
  check?: (value: ISODate) => string | null;
  /** Що сказати, коли без цієї дати зберігати нічого. */
  required?: string;
}) {
  const [text, setText] = useState(() => isoToInput(value));
  return (
    <CheckedInput
      label={label}
      {...(spoken && { accessibilityLabel: spoken })}
      hint={hint}
      value={text}
      placeholder="ДД.ММ.РРРР"
      keyboardType="number-pad"
      inputMode="numeric"
      inputAccessoryViewButtonLabel="Готово"
      maxLength={10}
      check={(typed) => {
        if (typed === '') return required ?? null;
        const iso = parseDateInput(typed);
        return iso ? (check?.(iso) ?? null) : 'Такої дати немає. Напиши як 05.01.2027';
      }}
      onChangeText={(raw) => {
        const next = formatDateInput(raw);
        setText(next);
        const iso = parseDateInput(next);
        if (iso) onChange(iso);
        else if (next === '') onChange(undefined);
      }}
    />
  );
}

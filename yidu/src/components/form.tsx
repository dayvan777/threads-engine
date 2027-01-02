import { createContext, type ReactNode, use, useEffect, useRef, useState } from 'react';
import type { TextInputInstance, TextInputProps } from 'react-native';
import { Input } from './controls';

/** Показує в полі помилку, якщо вона є, і повертає це поле. */
type Check = () => TextInputInstance | null;

const Checks = createContext<Set<Check>>(new Set());

/** Форма, яка не дає зберегти поле з помилкою. */
export function useForm() {
  const [checks] = useState(() => new Set<Check>());
  return {
    checks,
    /** Перевіряє всі поля разом. Курсор стає в перше з помилкою, тож вона завжди на екрані. */
    valid: () => {
      const bad = [...checks].flatMap((check) => check() ?? []);
      bad[0]?.focus();
      return bad.length === 0;
    },
  };
}

export const Form = ({ form, children }: { form: ReturnType<typeof useForm>; children: ReactNode }) => (
  <Checks value={form.checks}>{children}</Checks>
);

type Props = Omit<TextInputProps, 'value' | 'onChangeText'> & {
  label: string;
  hint?: string;
  value: string;
  onChangeText: (text: string) => void;
  /** Що не так із цим текстом і як виправити. null: усе гаразд. */
  check: (text: string) => string | null;
};

/** Поле з перевіркою: мовчить, поки людина друкує, і пояснює, коли вона пішла далі або зберігає. */
export function CheckedInput({ check, value, onChangeText, onBlur, ...rest }: Props) {
  const checks = use(Checks);
  const input = useRef<TextInputInstance>(null);
  /** Порожнє поле, до якого не торкались, ще не помилка. */
  const [typed, setTyped] = useState(false);
  const [shown, setShown] = useState(false);
  const problem = check(value);

  const latest = useRef(problem);
  useEffect(() => {
    latest.current = problem;
  }, [problem]);
  useEffect(() => {
    const run = () => {
      setShown(true);
      return latest.current === null ? null : input.current;
    };
    checks.add(run);
    return () => void checks.delete(run);
  }, [checks]);

  return (
    <Input
      {...rest}
      ref={input}
      value={value}
      error={shown ? problem : null}
      onChangeText={(text) => {
        setTyped(true);
        setShown(false);
        onChangeText(text);
      }}
      onBlur={(e) => {
        if (typed) setShown(true);
        onBlur?.(e);
      }}
    />
  );
}

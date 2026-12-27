// Без жодних імпортів, крім типів: цей файл потрібен і віджету, а Xcode збирає його окремо від застосунку.
import type { Face, WidgetProps } from './widget';

/** Числа ще немає або воно вже застаріло: лишається запрошення відкрити застосунок. */
export const EMPTY: Face = {
  state: 'neutral',
  name: '',
  headline: 'Скільки днів лишилось',
  number: '',
  unit: '',
  line: 'Відкрий Їду',
  lock: 'Відкрий Їду',
  brief: '',
  short: 'Відкрий Їду',
  used: 0,
  left: 0,
  next: null,
};

export const NOBODY: WidgetProps = { people: [EMPTY], active: 0 };

/** «Чиї дні»: уся родина або той, кого вибрано в застосунку. Обране значення система показує як є. */
export const FAMILY = 'Уся родина';
export const AUTO = 'Як у застосунку';

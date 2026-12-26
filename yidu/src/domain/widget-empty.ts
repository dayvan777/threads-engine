// Без жодних імпортів, крім типів: цей файл потрібен і віджету, а Xcode збирає його окремо від застосунку.
import type { WidgetProps } from './widget';

/** Числа ще немає або воно вже застаріло: лишається запрошення відкрити застосунок. */
export const EMPTY: WidgetProps = {
  state: 'neutral',
  name: '',
  headline: 'Скільки днів лишилось',
  number: '',
  unit: '',
  line: 'Відкрий Їду',
  lock: 'Відкрий Їду',
  short: 'Відкрий Їду',
  share: 0,
  bars: '',
  used: '',
  next: null,
};

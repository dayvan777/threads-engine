import type { IconKind } from '@/art/app-icon';
import { STYLES, type StyleId } from './embroidery';

export type AppIconInfo = {
  kind: IconKind;
  title: string;
  about: string;
  /** Решту відкриває «Їду Плюс». Приміряти можна всі. */
  free: boolean;
};

export const APP_ICONS: readonly AppIconInfo[] = [
  { kind: 'letter', title: 'Літера Ї', about: 'Зшита з повсті. Замість крапок два ґудзики.', free: true },
  { kind: 'klek', title: 'Клек', about: 'У хустці, бо в дорозі буває прохолодно.', free: true },
  { kind: 'cloth', title: 'Вишивка', about: 'Та сама, що й на твоєму рушнику.', free: true },
  { kind: 'sunflower', title: 'Соняшник', about: 'Дванадцять пелюсток на одному ґудзику.', free: false },
  { kind: 'bag', title: 'Сумка', about: 'Картата. Бачила більше країн, ніж паспорт.', free: false },
  { kind: 'road', title: 'Захід', about: 'Сонце сідає, а ти вже майже вдома.', free: false },
  { kind: 'bus', title: 'Рейс', about: 'Нічний. Фари-ґудзики світять до самого ранку.', free: false },
  { kind: 'tea', title: 'Чай', about: 'З лимоном. Ложка дзенькає на кожному стику.', free: false },
];

export type Worn = { kind: IconKind; style?: StyleId };

/** Імʼя іконки для iOS. Головна іконка імені не має, вишивка має своє для кожного краю. */
export const iconName = (kind: IconKind, style: StyleId): string | null =>
  kind === 'letter' ? null : kind === 'cloth' ? `cloth_${style}` : kind;

/** Що стоїть на телефоні за іменем, яке назвала iOS. Імʼя зі старої версії застосунку: вважаємо, що головна. */
export function readIcon(name: string | null): Worn {
  const known = APP_ICONS.find((i) => i.kind !== 'letter' && i.kind !== 'cloth' && i.kind === name);
  if (known) return { kind: known.kind };
  const style = STYLES.find((s) => iconName('cloth', s.id) === name);
  return style ? { kind: 'cloth', style: style.id } : { kind: 'letter' };
}

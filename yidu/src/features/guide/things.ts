import type { IconName } from '@/components/icon';
import type { Spool } from '@/components/token';
import type { ArticleId } from '@/data/guide';
import type { Legal } from '@/data/legal';

export type Thing = { icon: IconName; color: Spool };

/** Як виглядає кожна річ зі списку зборів. */
const THINGS: Record<string, Thing> = {
  visa: { icon: 'seal-check-fill', color: 'navy' },
  passport: { icon: 'identification-card-fill', color: 'red' },
  birth: { icon: 'baby-fill', color: 'yellow' },
  status: { icon: 'shield-check-fill', color: 'blue' },
  military: { icon: 'file-text-fill', color: 'green' },
  stay: { icon: 'house-fill', color: 'orange' },
  money: { icon: 'money-fill', color: 'green' },
  insurance: { icon: 'first-aid-fill', color: 'red' },
  return: { icon: 'calendar-check-fill', color: 'blue' },
  'green-card': { icon: 'car-fill', color: 'green' },
  licence: { icon: 'identification-card-fill', color: 'plum' },
  vignette: { icon: 'road-horizon-fill', color: 'navy' },
  kit: { icon: 'bandaids-fill', color: 'orange' },
  ticket: { icon: 'ticket-fill', color: 'yellow' },
  food: { icon: 'bread-fill', color: 'orange' },
  meds: { icon: 'pill-fill', color: 'plum' },
  roaming: { icon: 'device-mobile-fill', color: 'blue' },
  'exit-stamp': { icon: 'stamp-fill', color: 'navy' },
};

export const thing = (id: string): Thing => THINGS[id] ?? { icon: 'star-fill', color: 'blue' };

/** Обкладинки статей: колір від розділу, щоб сусідні теми трималися купи. */
export const COVER: Record<ArticleId | Legal['id'], Thing> = {
  questions: { icon: 'identification-card-fill', color: 'blue' },
  leaving: { icon: 'file-text-fill', color: 'navy' },
  customs: { icon: 'suitcase-rolling-fill', color: 'orange' },
  rule90: { icon: 'calendar-dots-fill', color: 'blue' },
  ees: { icon: 'seal-check-fill', color: 'green' },
  overstay: { icon: 'warning-fill', color: 'red' },
  protection: { icon: 'shield-check-fill', color: 'plum' },
  etias: { icon: 'ticket-fill', color: 'yellow' },
  outside: { icon: 'globe-hemisphere-west-fill', color: 'green' },
  car: { icon: 'car-fill', color: 'yellow' },
  pets: { icon: 'dog-fill', color: 'orange' },
  phone: { icon: 'device-mobile-fill', color: 'navy' },
  privacy: { icon: 'shield-check-fill', color: 'green' },
  terms: { icon: 'file-text-fill', color: 'navy' },
  thanks: { icon: 'heart-fill', color: 'red' },
};

import type { Offer } from '@/domain/shop';

/** Орієнтовні ціни для браузера та Expo Go. Справжні завжди називає App Store валютою людини. */
export const DEMO_OFFERS: Offer[] = [
  { id: 'year', price: '8,99 $', amount: 8.99, trial: 7, family: true },
  { id: 'life', price: '19,99 $', amount: 19.99, trial: 0, family: true },
  { id: 'month', price: '1,99 $', amount: 1.99, trial: 0, family: false },
];

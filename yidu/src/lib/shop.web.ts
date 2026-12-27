import type { Offer, Owned, PlanId } from '@/domain/shop';
import { DEMO_OFFERS } from './shop-demo';

export type Buy = 'bought' | 'cancelled' | 'waiting';

/** У браузері App Store немає: показуємо приклад, гроші не списуються. */
export const SHOP = false;
export const offers = async (): Promise<Offer[]> => DEMO_OFFERS;
export const owned = async (): Promise<Owned[]> => [];
export const buy = (_id: PlanId): Promise<Buy> => new Promise((done) => setTimeout(() => done('bought'), 700));
export const restore = async (): Promise<Owned[]> => [];
export const watch = (_onChange: () => void) => () => {};
export const manage = async (): Promise<void> => {};

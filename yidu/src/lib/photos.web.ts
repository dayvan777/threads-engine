import type { Library } from '@/domain/scan';

/** У браузері бібліотеки фото немає, і ми цього не приховуємо. */
export const PHOTOS = false;
export type PhotoAccess = 'all' | 'limited' | 'ask' | 'denied';
export const photoAccess = async (): Promise<PhotoAccess> => 'denied';
export const askPhotos = async (): Promise<PhotoAccess> => 'denied';
export const pickPhotos =
  (_: () => void): (() => void) =>
  () => {};
export const phoneLibrary: Library = { list: async () => [], locate: async () => null };

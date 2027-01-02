import { requireOptionalNativeModule } from 'expo';
import type { Library } from '@/domain/scan';

/** У збірці без цього модуля (скажімо, в Expo Go) знімків не прочитати, але застосунок має працювати. */
export const PHOTOS: boolean = requireOptionalNativeModule('ExpoMediaLibraryNext') !== null;
const media = () => require('expo-media-library') as typeof import('expo-media-library');

/** limited: людина відкрила лише вибрані знімки. */
export type PhotoAccess = 'all' | 'limited' | 'ask' | 'denied';

type Answer = { granted: boolean; canAskAgain: boolean; accessPrivileges?: 'all' | 'limited' | 'none' };
const read = ({ granted, canAskAgain, accessPrivileges }: Answer): PhotoAccess =>
  granted ? (accessPrivileges === 'limited' ? 'limited' : 'all') : canAskAgain ? 'ask' : 'denied';

export const photoAccess = (): Promise<PhotoAccess> =>
  media()
    .getPermissionsAsync(false, ['photo'])
    .then(read, () => 'denied');
export const askPhotos = (): Promise<PhotoAccess> =>
  media()
    .requestPermissionsAsync(false, ['photo'])
    .then(read, () => 'denied');

/**
 * Дає вибрати, які знімки видно застосунку. iOS не каже, коли вікно закрили, лише коли змінився сам вибір.
 * Повертає, як перестати чекати.
 */
export function pickPhotos(onChanged: () => void): () => void {
  const { addListener, presentPermissionsPicker } = media();
  const waiting = addListener(() => {
    waiting.remove();
    onChanged();
  });
  presentPermissionsPicker(['photo']).catch(() => waiting.remove());
  return () => waiting.remove();
}

/** Фото цього телефона. Беремо лише час і місце: жодного файла не відкриваємо, нічого не завантажуємо з iCloud. */
export const phoneLibrary: Library = {
  async list(from, to) {
    const { AssetField, MediaSubtype, MediaType, Query } = media();
    const list = await new Query()
      .eq(AssetField.MEDIA_TYPE, MediaType.IMAGE)
      .gte(AssetField.CREATION_TIME, from)
      .lt(AssetField.CREATION_TIME, to)
      .orderBy({ key: AssetField.CREATION_TIME, ascending: true })
      .exeForMetadata();
    // Знімок екрана місця не має ніколи.
    return list.flatMap(({ id, creationTime, mediaSubtypes }) =>
      creationTime === null || mediaSubtypes?.includes(MediaSubtype.SCREENSHOT) ? [] : [{ id, at: creationTime }],
    );
  },
  async locate(id) {
    const { Asset } = media();
    const place = await new Asset(id).getLocation();
    return place && { lat: place.latitude, lon: place.longitude };
  },
};

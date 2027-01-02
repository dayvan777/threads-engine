import { requireOptionalNativeModule } from 'expo';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { clearSharedPayloads, getSharedPayloads } from 'expo-sharing';
import type { Box } from './layout';

/** Те, що людина дала прочитати: вставлений текст або файл. */
export type Paper =
  | { text: string }
  | {
      bytes: () => Promise<Uint8Array>;
      /** Адреса для рідного читача. У браузері її немає. */
      uri?: string;
      /** Стирає нашу копію. Сам файл людини лишається, де був. */
      drop: () => void;
    };

/** Літери з картинок читає сам iPhone. В Expo Go цього модуля немає, там лишаються PDF і текст. */
type Reader = {
  text: (uri: string) => Promise<(Box & { page: number })[]>;
  recognize: (uri: string, languages: string[]) => Promise<(Box & { page: number })[]>;
};
const reader = requireOptionalNativeModule<Reader>('YiduReader');
export const SIGHT: boolean = reader !== null;
/** Системне вікно вибору фото: застосунок бачить лише те, що вибрано, тому дозволу не питає. */
export const SHOTS: boolean = SIGHT && requireOptionalNativeModule('ExponentImagePicker') !== null;
const gallery = () => require('expo-image-picker') as typeof import('expo-image-picker');

const file = (uri: string): Paper => ({
  uri,
  bytes: () => new File(uri).bytes(),
  drop: () => {
    try {
      new File(uri).delete();
    } catch {
      // Копію вже прибрала система.
    }
  },
});

/** Файли на вибір людини. Порожньо, якщо вона передумала. */
export async function pickFiles(): Promise<Paper[]> {
  const type = ['application/pdf', 'text/plain', ...(SIGHT ? ['image/*'] : [])];
  const { assets } = await DocumentPicker.getDocumentAsync({ type, copyToCacheDirectory: true, multiple: true });
  return (assets ?? []).map(({ uri }) => file(uri));
}

export async function pickShots(): Promise<Paper[]> {
  const { assets } = await gallery().launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: 6 });
  return (assets ?? []).map(({ uri }) => file(uri));
}

/** Скопійований текст. Порожньо, якщо його немає або людина не дозволила вставити. */
export async function copied(): Promise<string> {
  try {
    return await (require('expo-clipboard') as typeof import('expo-clipboard')).getStringAsync();
  } catch {
    return '';
  }
}

/**
 * Чим поділилися із застосунком. Посилання не беремо: щоб його прочитати, треба йти в мережу.
 * У збірці без розширення «Поділитись» порожньо.
 */
export function incoming(): Paper[] {
  try {
    return getSharedPayloads().flatMap(({ value, shareType }) =>
      shareType === 'text' ? [{ text: value }] : shareType === 'url' ? [] : [file(value)],
    );
  } catch {
    return [];
  }
}

/** Стирає і копії файлів, і сам запис про те, чим поділилися. */
export function dropIncoming() {
  try {
    clearSharedPayloads();
  } catch {
    // Розширення немає, тож і стирати нічого.
  }
}

/** Захищений PDF, який без пароля не відкрити. */
export const isLocked = (error: unknown) => (error as { code?: string } | null)?.code === 'ERR_LOCKED';

const sheets = (lines: (Box & { page: number })[]): Box[][] => {
  const pages: Box[][] = [];
  for (const line of lines) (pages[line.page] ??= []).push(line);
  return pages.filter(Boolean);
};
/** Готовий текст із PDF, якого не відкрив наш власний читач: наприклад, захищеного від змін. */
export const openPdf = async (uri: string): Promise<Box[][]> => sheets((await reader?.text(uri)) ?? []);
/** Літери з картинки. Без мов телефон визначає їх сам. */
export const look = async (uri: string, languages: string[]): Promise<Box[][]> => sheets((await reader?.recognize(uri, languages)) ?? []);

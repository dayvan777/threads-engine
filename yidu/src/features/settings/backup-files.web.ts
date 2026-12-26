import { copyText } from '@/lib/copy';

/** У браузері копія ходить через буфер обміну: завантаження файлів сторінці можуть заборонити. */
export const PASTE = true;

export const SAVE_FAILED = 'Браузер забороняє копіювати. Відкрий сторінку в окремій вкладці';

export const shareBackup = copyText;

export const pickBackup = async (): Promise<string | null> => null;

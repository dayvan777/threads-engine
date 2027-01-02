import { File, FileMode } from 'expo-file-system';
import type { Source } from '@/domain/timeline';

/** Вибраний файл. Дочитали чи передумали, його треба закрити. */
export type Picked = Source & { close: () => void };

/**
 * Файл Хронології з вікна системи, або null, якщо людина передумала. Показуємо файли будь-якого виду:
 * чужий краще відхилити словами, ніж лишити сірим без пояснень.
 * iOS дає тимчасову копію, а не сам файл. Ми її лише читаємо, а тоді видаляємо.
 */
export async function pickTimeline(): Promise<Picked | null> {
  const { result: copy } = await File.pickFileAsync();
  if (!copy) return null;
  const drop = () => {
    // Деінде, крім iOS, це був би сам файл людини.
    if (process.env.EXPO_OS !== 'ios') return;
    try {
      if (copy.exists) copy.delete();
    } catch {
      // Не вийшло, то її прибере сама iOS: тимчасову теку вона чистить, щойно застосунок закрито.
    }
  };
  try {
    const file = copy.open(FileMode.ReadOnly);
    return {
      size: file.size ?? 0,
      async read(from, length) {
        file.offset = from;
        return new TextDecoder().decode(await file.readBytes(length));
      },
      close() {
        file.close();
        drop();
      },
    };
  } catch (error) {
    drop();
    throw error;
  }
}

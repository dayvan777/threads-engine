import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { toISO, today } from '@/lib/dates';

/** На iPhone копія це файл, його вибирають, а не вставляють. */
export const PASTE = false;

export const SAVE_FAILED = 'Копію створити не вдалося. Спробуй ще раз';

/** Файл копії відкривається у меню «Поділитись»: Файли, пошта, AirDrop. */
export async function shareBackup(json: string): Promise<void> {
  const file = new File(Paths.cache, `Їду, копія ${toISO(today())}.json`);
  if (file.exists) file.delete();
  await file.write(json);
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json' });
}

/** Текст вибраного файлу або null, якщо людина передумала. */
export async function pickBackup(): Promise<string | null> {
  const result = await DocumentPicker.getDocumentAsync({ type: 'application/json', copyToCacheDirectory: true });
  if (result.canceled) return null;
  return new File(result.assets[0].uri).text();
}

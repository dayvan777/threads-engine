import { getDocumentAsync } from 'expo-document-picker';
import type { Source } from '@/domain/timeline';

export type Picked = Source & { close: () => void };

/** У браузері файл лишається там, де був: сторінка читає його шматками й нікуди не надсилає. */
export async function pickTimeline(): Promise<Picked | null> {
  const { assets } = await getDocumentAsync({ base64: false });
  const file = assets?.[0].file;
  if (!file) return null;
  return {
    size: file.size,
    read: (from, length) => file.slice(from, from + length).text(),
    close: () => URL.revokeObjectURL(assets[0].uri),
  };
}

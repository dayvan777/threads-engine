import * as DocumentPicker from 'expo-document-picker';
import type { Box } from './layout';

export type Paper = { text: string } | { bytes: () => Promise<Uint8Array>; uri?: string; drop: () => void };

/** Браузер картинок не читає, і ми кажемо про це прямо: жодного сервера, який зробив би це за нього, у нас немає. */
export const SIGHT = false;
export const SHOTS = false;

export async function pickFiles(): Promise<Paper[]> {
  const { assets } = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'text/plain'], multiple: true, base64: false });
  return (assets ?? []).map(({ uri, file }) => ({
    bytes: async () => new Uint8Array(await (file ?? (await fetch(uri))).arrayBuffer()),
    drop: () => URL.revokeObjectURL(uri),
  }));
}
/** Порожньо, якщо скопійовано не текст або браузер не пускає до нього сторінку. */
export async function copied(): Promise<string> {
  try {
    return await navigator.clipboard.readText();
  } catch {
    return '';
  }
}
export const pickShots = async (): Promise<Paper[]> => [];
export const incoming = (): Paper[] => [];
export const dropIncoming = () => {};
export const isLocked = (_: unknown) => false;
export const openPdf = async (_: string): Promise<Box[][]> => [];
export const look = async (_: string, __: string[]): Promise<Box[][]> => [];

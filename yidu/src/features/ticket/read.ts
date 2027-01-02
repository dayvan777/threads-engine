import { strFromU8 } from 'fflate';
import { readTicket } from '@/domain/ticket';
import type { Day } from '@/lib/dates';
import { type Box, readings } from '@/lib/layout';
import { isLocked, look, openPdf, type Paper, SIGHT } from '@/lib/papers';
import { readPdf } from '@/lib/pdf';

/** none: прочитали, але дороги там немає; picture: самі картинки, а тут їх не прочитати. */
export type Trouble = 'none' | 'locked' | 'picture' | 'broken';
/** Тексти живуть лише в пам'яті, поки відкрито екран: щоб до квитка туди можна було додати квиток назад. */
export type Read = { documents: string[][]; failed: Trouble | null };

/** Якщо телефон не вгадав мови сам. Перша в списку головна: квитки звідси найчастіше українською. */
const LANGUAGES = ['uk-UA', 'ru-RU', 'pl-PL', 'en-US', 'de-DE', 'cs-CZ', 'ro-RO', 'it-IT', 'fr-FR', 'es-ES'];

/** Читає все, що дали, і одразу стирає копії. Помилки тут не падають: кожна стає причиною, яку видно людині. */
export async function readPapers(papers: readonly Paper[], today: Day): Promise<Read> {
  const documents: string[][] = [];
  let failed: Trouble | null = null;
  for (const paper of papers) {
    try {
      const document = await readPaper(paper, today);
      if (typeof document === 'string') failed = document;
      else documents.push(document);
    } catch (error) {
      failed = isLocked(error) ? 'locked' : 'broken';
    } finally {
      if (!('text' in paper)) paper.drop();
    }
  }
  return { documents, failed };
}

/** Пробуємо від точного до приблизного, аж поки в тексті не знайдеться дорога. */
async function readPaper(paper: Paper, today: Day): Promise<string[] | Trouble> {
  const good = (ways: string[]) => readTicket([ways], today) !== null;
  if ('text' in paper) return good([paper.text]) ? [paper.text] : 'none';

  const bytes = await paper.bytes();
  const { state, sheets } = readPdf(bytes);
  if (state === 'broken' && isPlain(bytes)) {
    const text = strFromU8(bytes);
    return good([text]) ? [text] : 'none';
  }
  const own = readings(sheets);
  if (good(own)) return own;
  const { uri } = paper;
  if (!SIGHT || !uri) return state === 'text' ? 'none' : state === 'broken' && isImage(bytes) ? 'picture' : state;

  const more: (() => Promise<Box[][]>)[] = [() => look(uri, []), () => look(uri, LANGUAGES)];
  if (state === 'locked') more.unshift(() => openPdf(uri));
  for (const read of more) {
    const ways = readings(await read());
    if (good(ways)) return ways;
  }
  return 'none';
}

/** JPEG, PNG, GIF, WEBP або HEIC: вид файла написано на самому початку. */
const isImage = (bytes: Uint8Array) => /^(ÿØÿ|\x89PNG|GIF8|RIFF[^]{4}WEBP|[^]{4}ftyp)/.test(strFromU8(bytes.subarray(0, 12), true));

/** Звичайний текст: у файлах інших видів майже одразу трапляються нулі. */
const isPlain = (bytes: Uint8Array) => bytes.length > 0 && !bytes.subarray(0, 2048).some((b) => b < 9 || (b > 13 && b < 32));

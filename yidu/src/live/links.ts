import { xchacha20poly1305 } from '@noble/ciphers/chacha.js';
import { getRandomBytes } from 'expo-crypto';
import { isObj, isText } from '@/domain/read';
import { rpc } from './server';

/**
 * Посилання для рідних. Телефон шифрує дані сам, на сервері лежить лише шифр, а ключ є тільки в коді,
 * який людина надсилає рідним. owner доводить, що посилання моє: з ним його оновлюють і забирають.
 */
export type FamilyLink = { id: string; owner: string; key: string };

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

/** Свій base64url, бо в Hermes немає Buffer, а btoa не для байтів. */
export function toBase64url(data: Uint8Array): string {
  let text = '';
  for (let i = 0; i < data.length; i += 3) {
    const three = (data[i] << 16) | ((data[i + 1] ?? 0) << 8) | (data[i + 2] ?? 0);
    const chars = Math.min(data.length - i, 3) + 1;
    for (let k = 0; k < chars; k++) text += ALPHABET[(three >> (18 - 6 * k)) & 63];
  }
  return text;
}

/** Строго: чужий знак, зайвий знак чи зайві біти в кінці дають null. Тож в одних даних лише один запис. */
export function fromBase64url(text: string): Uint8Array | null {
  const data = new Uint8Array(Math.floor((text.length * 3) / 4));
  let bits = 0;
  let size = 0;
  let n = 0;
  for (const char of text) {
    const value = ALPHABET.indexOf(char);
    if (value < 0) return null;
    bits = (bits << 6) | value;
    size += 6;
    if (size < 8) continue;
    size -= 8;
    data[n++] = bits >> size;
    bits &= (1 << size) - 1;
  }
  return size < 6 && bits === 0 ? data : null;
}

/** Випадковий початок XChaCha20. Він такий довгий, що випадкові не повторяться, скільки б разів ми не оновлювали. */
const NONCE = 24;

/** Випадковий початок, а за ним шифр із печаткою, яка виказує будь-яку зміну. */
export function seal(payload: unknown, key: Uint8Array): string {
  const nonce = getRandomBytes(NONCE);
  const sealed = xchacha20poly1305(key, nonce).encrypt(new TextEncoder().encode(JSON.stringify(payload)));
  const body = new Uint8Array(NONCE + sealed.length);
  body.set(nonce);
  body.set(sealed, NONCE);
  return toBase64url(body);
}

/** null: ключ не той, дані змінені або обрізані. */
export function open(body: string, key: Uint8Array): unknown | null {
  const data = fromBase64url(body);
  if (!data) return null;
  try {
    const plain = xchacha20poly1305(key, data.subarray(0, NONCE)).decrypt(data.subarray(NONCE));
    return JSON.parse(new TextDecoder().decode(plain));
  } catch {
    return null;
  }
}

const ID_BYTES = 16;
const KEY_BYTES = 32;

/** Усе посилання таємне, тому зберігати його слід у Keychain, а не поряд із поїздками. */
export function newLink(): FamilyLink {
  const [id, owner, key] = [ID_BYTES, ID_BYTES, KEY_BYTES].map((n) => toBase64url(getRandomBytes(n)));
  return { id, owner, key };
}

const ANSWERS = ['ok', 'denied', 'invalid', 'limited'] as const;

/** Створює посилання або оновлює своє. Строк у днях щоразу починається спочатку. */
export async function publish(link: FamilyLink, payload: unknown, days: number): Promise<(typeof ANSWERS)[number] | 'down'> {
  const body = seal(payload, fromBase64url(link.key)!);
  const said = await rpc('put_link', { id: link.id, owner: link.owner, body, days }).catch(() => 'down');
  return ANSWERS.find((x) => x === said) ?? 'down';
}

/** 'gone': доступ забрали або строк минув. 'broken': ключ не підходить. 'down': зараз не вийшло. */
export async function fetchLink(id: string, key: string): Promise<{ payload: unknown; updatedAt: number } | 'gone' | 'down' | 'broken'> {
  const rows = await rpc('get_link', { id }).catch(() => null);
  if (!Array.isArray(rows)) return 'down';
  if (!rows.length) return 'gone';
  const [row] = rows;
  const secret = fromBase64url(key);
  if (!secret || !isObj(row) || !isText(row.body) || !isText(row.updated_at)) return 'broken';
  const payload = open(row.body, secret);
  const updatedAt = Date.parse(row.updated_at);
  return payload === null || Number.isNaN(updatedAt) ? 'broken' : { payload, updatedAt };
}

/** Забирає доступ. Сервер каже 'denied' і тоді, коли посилання вже немає: для власника це те саме, що 'ok'. */
export async function withdraw({ id, owner }: FamilyLink): Promise<'ok' | 'down'> {
  const said = await rpc('drop_link', { id, owner }).catch(() => 'down');
  return said === 'ok' || said === 'denied' ? 'ok' : 'down';
}

/** Те, що отримують рідні. owner сюди не потрапляє: читати вони можуть, змінити чи забрати ні. */
export const linkCode = ({ id, key }: Pick<FamilyLink, 'id' | 'key'>): string => `${id}.${key}`;

function readCode(code: string): Pick<FamilyLink, 'id' | 'key'> | null {
  const [id, key = '', ...more] = code.split('.');
  const fits = fromBase64url(id)?.length === ID_BYTES && fromBase64url(key)?.length === KEY_BYTES;
  return fits && !more.length ? { id, key } : null;
}

/** Приймає сам код або повне посилання з кодом після # чи в ?f=. Усе інше null. */
export function parseCode(text: string): Pick<FamilyLink, 'id' | 'key'> | null {
  const given = text.trim();
  if (!/^[a-z][a-z\d+.-]*:\/\/\S+$/i.test(given)) return readCode(given);
  const [address, ...anchor] = given.split('#');
  return readCode(anchor.join('#')) ?? readCode(/[?&]f=([^&]*)/.exec(address)?.[1] ?? '');
}

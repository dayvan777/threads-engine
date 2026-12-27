import { pack, type Shared, unpack } from '@/domain/kin';
import { fromBase64url, parseCode, toBase64url } from './links';

/**
 * Код, яким рідні діляться днями. Знімок несе самі дні й працює без жодного сервера, але сам не оновиться.
 * Живий несе лише адресу й ключ, а дні щоразу беруться із сервера.
 */
export type KinCode = { kind: 'still'; code: string; shared: Shared } | { kind: 'live'; code: string; id: string; key: string };

const STILL = 's.';

/** Адреса сторінки, де дні видно й без застосунку. Поки сайту немає, код відкриває лише сам застосунок. */
const SITE = process.env.EXPO_PUBLIC_YIDU_SITE;
/** На сайті код стоїть після «#»: цю частину адреси браузер серверу не надсилає. */
export const linkTo = (code: string): string => (SITE ? `${SITE}/r#${code}` : `yidu://r?f=${code}`);

/** Повідомлення рідним. Код можна вставити разом з усім текстом. */
export const letter = (code: string): string =>
  SITE
    ? `Мої дні в Європі, щоб не гадати, коли я вдома:\n${linkTo(code)}`
    : `Мої дні в Європі, щоб не гадати, коли я вдома. Відкрий у «Їду» розділ «Рідні» і встав це повідомлення:\n\n${code}`;

export const snapshotCode = (shared: Shared): string => STILL + toBase64url(new TextEncoder().encode(JSON.stringify(pack(shared))));

function readStill(code: string): KinCode | null {
  const data = fromBase64url(code.slice(STILL.length));
  if (!data?.length) return null;
  try {
    const shared = unpack(JSON.parse(new TextDecoder().decode(data)));
    return shared && { kind: 'still', code, shared };
  } catch {
    return null;
  }
}

/** Знаходить код і в посиланні, і всередині цілого повідомлення: люди копіюють не лише його. */
export function readKinCode(text: string): KinCode | null {
  for (const [word] of text.matchAll(/[\w-]+\.[\w-]+/g)) {
    if (word.startsWith(STILL)) {
      const still = readStill(word);
      if (still) return still;
    }
    const live = parseCode(word);
    if (live) return { kind: 'live', code: word, ...live };
  }
  return null;
}

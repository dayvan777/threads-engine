import { pack, type Shared, unpack } from '@/domain/kin';
import { fromBase64url, parseCode, toBase64url } from './links';

/**
 * Код, яким рідні діляться днями. Знімок несе самі дні й працює без жодного сервера, але сам не оновиться.
 * Живий несе лише адресу й ключ, а дні щоразу беруться із сервера.
 */
export type KinCode = { kind: 'still'; shared: Shared } | { kind: 'live'; id: string; key: string };

const STILL = 's.';

export const snapshotCode = (shared: Shared): string => STILL + toBase64url(new TextEncoder().encode(JSON.stringify(pack(shared))));

function readStill(code: string): KinCode | null {
  const data = fromBase64url(code.slice(STILL.length));
  if (!data?.length) return null;
  try {
    const shared = unpack(JSON.parse(new TextDecoder().decode(data)));
    return shared && { kind: 'still', shared };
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
    if (live) return { kind: 'live', ...live };
  }
  return null;
}

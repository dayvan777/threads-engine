/**
 * Власний сервер «Їду»: спільні черги і посилання для рідних. Що він знає й чого ні, написано в backend/README.md.
 * Expo підставляє змінні під час збірки, тому звертатись до них можна лише так, повними назвами.
 */
const url = process.env.EXPO_PUBLIC_YIDU_URL;
const key = process.env.EXPO_PUBLIC_YIDU_KEY;

/** null: сервера немає, і все, що без нього не працює, застосунок ховає. */
export const SERVER: { url: string; key: string } | null = url && key ? { url: url.replace(/\/+$/, ''), key } : null;

/** Довше люди на кордоні не чекають, а зв'язок там буває поганий. */
const TIMEOUT = 8_000;

/** Немає мережі, сервер мовчить або відповів не тим. Людині різниці немає: зараз не вийшло. */
export class ServerError extends Error {
  readonly reason = 'down';
  constructor(what: string) {
    super(`server: ${what}`);
  }
}

/** Викликає функцію бази. Дані йдуть у тілі запиту, а не в адресі: адреси лишаються в журналах. */
export async function rpc(name: string, args: Record<string, unknown>, { signal }: { signal?: AbortSignal } = {}): Promise<unknown> {
  if (!SERVER) throw new ServerError('not configured');
  if (signal?.aborted) throw new ServerError('aborted');
  const request = new AbortController();
  let stop = () => {};
  // Скасування fetch не завжди дає відповідь одразу, тому не чекаємо на нього, а перериваємось самі.
  const stopped = new Promise<never>((_, reject) => {
    stop = () => {
      request.abort();
      reject(new ServerError('no answer'));
    };
  });
  const timer = setTimeout(stop, TIMEOUT);
  signal?.addEventListener('abort', stop);
  const ask = async () => {
    const response = await fetch(`${SERVER.url}/rest/v1/rpc/${name}`, {
      method: 'POST',
      // Ключ двічі, бо саме так до бази звертається офіційний клієнт Supabase.
      headers: { apikey: SERVER.key, Authorization: `Bearer ${SERVER.key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
      signal: request.signal,
    });
    if (!response.ok) throw new ServerError(String(response.status));
    return response.json();
  };
  try {
    return await Promise.race([ask(), stopped]);
  } catch (error) {
    throw error instanceof ServerError ? error : new ServerError(String(error));
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', stop);
  }
}

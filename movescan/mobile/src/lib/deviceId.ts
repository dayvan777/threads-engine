export interface KeyValueStore {
  get(k: string): Promise<string | null>;
  set(k: string, v: string): Promise<void>;
}

export const DEVICE_ID_KEY = "movescan.deviceId";
const VALID = /^[A-Za-z0-9_-]{16,64}$/;

/** 32 lowercase hex chars from 16 random bytes. */
export function hexId(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function defaultGenerate(): string {
  return hexId(globalThis.crypto.getRandomValues(new Uint8Array(16)));
}

/** Returns the stored device id, or creates, stores and returns a new one. */
export async function getDeviceId(store: KeyValueStore, generate: () => string = defaultGenerate): Promise<string> {
  const existing = await store.get(DEVICE_ID_KEY);
  if (existing !== null && VALID.test(existing)) return existing;
  const id = generate();
  await store.set(DEVICE_ID_KEY, id);
  return id;
}

import * as SecureStore from "expo-secure-store";
import { getRandomBytes } from "expo-crypto";
import { getDeviceId, hexId, type KeyValueStore } from "~/lib/deviceId";

export const secureStore: KeyValueStore = {
  get: (k) => SecureStore.getItemAsync(k),
  set: (k, v) => SecureStore.setItemAsync(k, v),
};

/** The device id, persisted in the iOS keychain. */
export function getNativeDeviceId(): Promise<string> {
  return getDeviceId(secureStore, () => hexId(getRandomBytes(16)));
}

import * as SecureStore from 'expo-secure-store';

/** Ключі доступу лежать у зв'язці ключів iOS, а не поруч зі звичайними даними. */
export const secret = {
  get: (name: string): Promise<string | null> => SecureStore.getItemAsync(name).catch(() => null),
  set: (name: string, value: string): Promise<void> => SecureStore.setItemAsync(name, value).catch(() => {}),
  remove: (name: string): Promise<void> => SecureStore.deleteItemAsync(name).catch(() => {}),
};

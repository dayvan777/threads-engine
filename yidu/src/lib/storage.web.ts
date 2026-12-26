import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Сховище, яке не падає. У приватному режимі браузера або вбудованій сторінці
 * запис може бути заборонений: тоді дані живуть, поки відкрито застосунок.
 */
const memory = new Map<string, string>();

export const storage = {
  async getItem(key: string): Promise<string | null> {
    try {
      return (await AsyncStorage.getItem(key)) ?? memory.get(key) ?? null;
    } catch {
      return memory.get(key) ?? null;
    }
  },
  async setItem(key: string, value: string): Promise<void> {
    memory.set(key, value);
    try {
      await AsyncStorage.setItem(key, value);
    } catch {
      // Лишається копія в пам'яті.
    }
  },
  async removeItem(key: string): Promise<void> {
    memory.delete(key);
    try {
      await AsyncStorage.removeItem(key);
    } catch {
      // Немає що прибирати.
    }
  },
};

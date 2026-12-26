import AsyncStorage from '@react-native-async-storage/async-storage';

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/**
 * Сховище телефона. Воно може відмовити: скажімо, після перезавантаження, поки екран не розблокували.
 * Відмова не означає «порожньо», тому читання або дає відповідь, або падає, і не вдає, що даних немає.
 */
export const storage = {
  async getItem(key: string): Promise<string | null> {
    for (const pause of [100, 400]) {
      try {
        return await AsyncStorage.getItem(key);
      } catch {
        await wait(pause);
      }
    }
    return AsyncStorage.getItem(key);
  },
  setItem: (key: string, value: string): Promise<void> => AsyncStorage.setItem(key, value),
  removeItem: (key: string): Promise<void> => AsyncStorage.removeItem(key),
};

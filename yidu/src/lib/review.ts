import { isAvailableAsync, requestReview } from 'expo-store-review';

/** Системне вікно з зірками. Чи показувати його, вирішує App Store; у браузері його немає. */
export async function askReview(): Promise<void> {
  try {
    if (await isAvailableAsync()) await requestReview();
  } catch {
    // Відгук не вартий того, щоб через нього щось ламалось.
  }
}

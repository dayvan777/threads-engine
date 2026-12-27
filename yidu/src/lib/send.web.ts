import { showToast } from '@/state/overlay';
import { copyText } from './copy';

export const SEND_LABEL = 'Скопіювати словами';

/** Браузер не завжди вміє ділитись, тому текст копіюється. */
export async function sendText(message: string): Promise<void> {
  try {
    await copyText(message);
    showToast('Скопійовано. Встав у повідомлення');
  } catch {
    showToast('Браузер забороняє копіювати. Відкрий сторінку в окремій вкладці');
  }
}

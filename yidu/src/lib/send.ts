import { Share } from 'react-native';

export const SEND_LABEL = 'Надіслати словами';

/** Повідомлення рідним чи в чат автобуса через системне меню. */
export async function sendText(message: string): Promise<void> {
  await Share.share({ message });
}

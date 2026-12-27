import { getIcon, isSupported, setIcon } from 'expo-quick-actions/icon';

/** Чи може цей застосунок змінити свою іконку. Лише власна збірка для iPhone: Expo Go і браузер іконки не міняють. */
export const ICONS: boolean = Boolean(isSupported && setIcon && getIcon);

/** Імʼя поставленої іконки. null: стоїть головна. */
export const currentIcon = async (): Promise<string | null> => (await getIcon?.()) ?? null;

/** Ставить іконку. Про зміну людині каже сама iOS, своїм вікном. */
export const wearIcon = async (name: string | null): Promise<string | null> => (await setIcon?.(name)) ?? null;

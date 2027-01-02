import * as Notifications from 'expo-notifications';
import { fireAt, type Reminder } from '@/domain/reminders';

export type Access = 'granted' | 'denied' | 'ask';

/** На iPhone нагадування ставить сама система: сервер не потрібен. */
export const NOTIFY = true;

/** iOS тримає не більше 64 запланованих сповіщень на застосунок. */
const LIMIT = 60;

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

const read = (p: Notifications.NotificationPermissionsStatus): Access => (p.granted ? 'granted' : p.canAskAgain ? 'ask' : 'denied');

export const getAccess = (): Promise<Access> => Notifications.getPermissionsAsync().then(read, () => 'denied');

export const askAccess = (): Promise<Access> =>
  Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } }).then(read, () => 'denied');

/** Питання про кордон чекають свого часу окремо: нагадування, які плануються наново, їх не чіпають. */
const FENCE = 'fence-';

let latest = 0;
let queue = Promise.resolve();

/**
 * Замінює всі заплановані нагадування новим списком. Списки стають по черзі, інакше два поспіль змішались би в один.
 * `keep`: нагадування, про яке зараз нічого не відомо, тож хай лишається, як було.
 */
export function schedule(list: Reminder[], keep?: string): Promise<void> {
  const mine = ++latest;
  queue = queue.then(() => (mine === latest ? replace(list, keep) : undefined)).catch(() => {});
  return queue;
}

async function replace(list: Reminder[], keep?: string) {
  const now = (await Notifications.getAllScheduledNotificationsAsync()).map((n) => n.identifier);
  const old = now.filter((id) => !id.startsWith(FENCE) && id !== keep);
  await Promise.all(old.map((id) => Notifications.cancelScheduledNotificationAsync(id)));
  const ahead = list.filter((r) => fireAt(r.day).getTime() > Date.now());
  for (const r of ahead.slice(0, LIMIT))
    await Notifications.scheduleNotificationAsync({
      identifier: r.id,
      content: { title: r.title, body: r.body, data: { href: r.href } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: fireAt(r.day) },
    });
}

type Note = { id: string; title: string; body: string; href: string };

/** Одне сповіщення просто зараз. Нове з тим самим `id` заступає старе, тож вони не збираються в купу. */
export async function notifyNow({ id, title, body, href }: Note): Promise<void> {
  await Notifications.scheduleNotificationAsync({ identifier: id, content: { title, body, data: { href } }, trigger: null });
}

/** Сповіщення на потім: iPhone покаже його сам, навіть якщо застосунок спить. */
export async function notifyAt({ id, title, body, href }: Note, at: number): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    identifier: id,
    content: { title, body, data: { href } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(at) },
  });
}

/** Сповіщення більше не до речі: прибираємо і заплановане, і те, що вже на екрані блокування. */
export async function withdraw(id: string): Promise<void> {
  await Promise.all([Notifications.cancelScheduledNotificationAsync(id), Notifications.dismissNotificationAsync(id)]);
}

/** Дотик до сповіщення, зокрема той, що запустив застосунок. */
export function onOpen(go: (href: string) => void): () => void {
  const open = (response: Notifications.NotificationResponse | null) => {
    const href = response?.notification.request.content.data?.href;
    if (typeof href !== 'string') return;
    Notifications.clearLastNotificationResponse();
    go(href);
  };
  open(Notifications.getLastNotificationResponse());
  const subscription = Notifications.addNotificationResponseReceivedListener(open);
  return () => subscription.remove();
}

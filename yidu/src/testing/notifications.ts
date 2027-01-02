/** Дотик людини до сповіщення: так про нього каже система. */
type Tap = { notification: { request: { content: { data: { href: string } } } } };
export const tap = (href: string): Tap => ({ notification: { request: { content: { data: { href } } } } });

const empty = () => ({
  granted: false,
  canAskAgain: true,
  planned: [] as { identifier: string }[],
  /** Зняті з екрана блокування. */
  dismissed: [] as string[],
  /** Дотик, яким запустили застосунок. */
  launched: null as Tap | null,
  listeners: new Set<(tap: Tap) => void>(),
});

/** Центр сповіщень iPhone. У тестах його немає, тому тут маленька підробка на межі з системою. */
export const center = empty();

export const resetCenter = () => Object.assign(center, empty());

/** Те, що бачить застосунок замість `expo-notifications`. */
export const module = {
  SchedulableTriggerInputTypes: { DATE: 'date' },
  setNotificationHandler: () => {},
  getPermissionsAsync: async () => ({ ...center }),
  requestPermissionsAsync: async () => ({ ...center, granted: (center.granted = true) }),
  cancelAllScheduledNotificationsAsync: async () => void (center.planned = []),
  getAllScheduledNotificationsAsync: async () => [...center.planned],
  cancelScheduledNotificationAsync: async (id: string) => void (center.planned = center.planned.filter((n) => n.identifier !== id)),
  dismissNotificationAsync: async (id: string) => void center.dismissed.push(id),
  // Нове з тим самим ідентифікатором заступає старе.
  scheduleNotificationAsync: async (n: { identifier: string }) =>
    void (center.planned = [...center.planned.filter((old) => old.identifier !== n.identifier), n]),
  getLastNotificationResponse: () => center.launched,
  clearLastNotificationResponse: () => void (center.launched = null),
  addNotificationResponseReceivedListener: (listener: (tap: Tap) => void) => {
    center.listeners.add(listener);
    return { remove: () => void center.listeners.delete(listener) };
  },
};

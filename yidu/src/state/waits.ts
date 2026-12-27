import { randomUUID } from 'expo-crypto';
import type { QueueReport } from '@/domain/changes';
import { secret } from '@/lib/secret';
import { sendReport } from '@/live/community';
import { SERVER } from '@/live/server';
import { useStore } from './store';

const MINUTE = 60_000;
const DEVICE = 'yidu-device';
/** На кордоні зв'язок то є, то немає, тому пробуємо кілька разів. */
const PAUSES = [0, 1, 4, 10];
/** Час звіту ставить сервер, коли його отримає. Пізніше це вже була б інша черга. */
const LATE = 20 * MINUTE;

/** Випадковий id телефона: лише щоб одна людина не писала двічі. З людьми й поїздками його не пов'язано. */
async function device(): Promise<string> {
  const known = await secret.get(DEVICE);
  if (known) return known;
  const id = randomUUID();
  await secret.set(DEVICE, id);
  return id;
}
export const forgetDevice = (): Promise<void> => secret.remove(DEVICE);

/** Каже іншим, скільки довелось чекати. Лише якщо людина сама це дозволила. */
export async function giveWait(report: QueueReport): Promise<void> {
  const { shareWaits, sample } = useStore.getState().settings;
  if (!SERVER || sample || !shareWaits || report.minutes < 1) return;
  const phone = await device();
  for (const pause of PAUSES) {
    if (pause) await new Promise((done) => setTimeout(done, pause * MINUTE));
    if (Date.now() - report.at > LATE || (await sendReport(report, phone)) !== 'down') return;
  }
}

import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { type Report, reportHtml } from '@/domain/report';
import type { Traveler } from '@/domain/travel';
import { showToast } from '@/state/overlay';

export const EXPORT_LABEL = 'Поділитись довідкою PDF';

/** PDF українською та англійською: зберегти у Файли або надіслати. */
export async function exportReport(report: Report, traveler: Traveler): Promise<void> {
  try {
    const printed = await Print.printToFileAsync({ html: reportHtml(report, traveler) });
    const named = new File(Paths.cache, 'yidu-90-180.pdf');
    if (named.exists) named.delete();
    await new File(printed.uri).move(named);
    await Sharing.shareAsync(named.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
  } catch {
    showToast('Не вдалося створити PDF. Спробуй ще раз');
  }
}

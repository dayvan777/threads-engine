import { type Report, reportText } from '@/domain/report';
import type { Traveler } from '@/domain/travel';
import { copyText } from '@/lib/copy';
import { showToast } from '@/state/overlay';

export const EXPORT_LABEL = 'Скопіювати довідку про поїздки';

/** У браузері довідка копіюється текстом. */
export async function exportReport(report: Report, traveler: Traveler): Promise<void> {
  try {
    await copyText(reportText(report, traveler));
    showToast('Довідку скопійовано. Встав її в нотатки або повідомлення');
  } catch {
    showToast('Браузер забороняє копіювати. Відкрий сторінку в окремій вкладці');
  }
}

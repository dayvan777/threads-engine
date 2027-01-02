import { Asset } from 'expo-asset';
import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import type { Report } from '@/domain/report';
import type { Traveler } from '@/domain/travel';
import { showToast } from '@/state/overlay';
import { useStore } from '@/state/store';
import { type FontName, reportPage, SHEET } from './page';

export const EXPORT_LABEL = 'Поділитись довідкою PDF';

const FONTS: Record<FontName, number> = {
  'DINish-Medium': require('../../../assets/fonts/DINish-Medium.ttf'),
  'DINish-Bold': require('../../../assets/fonts/DINish-Bold.ttf'),
  'DelaGothicOne-Regular': require('../../../assets/fonts/DelaGothicOne-Regular.ttf'),
};

/** Сторінка друкується окремо від застосунку і його шрифтів не бачить, тому вони їдуть усередині неї. */
async function fonts() {
  const read = Object.entries(FONTS).map(async ([name, source]) => {
    const { localUri, uri } = await Asset.fromModule(source).downloadAsync();
    return [name, await new File(localUri ?? uri).base64()] as const;
  });
  return Object.fromEntries(await Promise.all(read));
}

/** PDF українською та англійською: зберегти у Файли або надіслати. */
export async function exportReport(report: Report, traveler: Traveler): Promise<void> {
  try {
    const { embroidery } = useStore.getState().settings;
    // Без шрифтів довідка теж годиться: телефон підставить свої.
    const html = reportPage(report, traveler, { embroidery, fonts: await fonts().catch(() => ({})) });
    const { width, height, margin } = SHEET;
    const printed = await Print.printToFileAsync({
      html,
      width,
      height,
      margins: { top: margin, right: margin, bottom: margin, left: margin },
    });
    const named = new File(Paths.cache, 'travel-record-90-180.pdf');
    if (named.exists) named.delete();
    await new File(printed.uri).move(named);
    await Sharing.shareAsync(named.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
  } catch {
    showToast('Не вдалося створити PDF. Спробуй ще раз');
  }
}

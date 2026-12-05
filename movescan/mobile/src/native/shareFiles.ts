import { FunnelDisplay_600SemiBold } from "@expo-google-fonts/funnel-display/600SemiBold";
import { FunnelSans_400Regular } from "@expo-google-fonts/funnel-sans/400Regular";
import { FunnelSans_500Medium } from "@expo-google-fonts/funnel-sans/500Medium";
import { Asset } from "expo-asset";
import { EncodingType, readAsStringAsync } from "expo-file-system/legacy";
import { printToFileAsync } from "expo-print";
import { shareAsync } from "expo-sharing";
import type { ComponentRef, RefObject } from "react";
import { Share, type View } from "react-native";
import { captureRef, releaseCapture } from "react-native-view-shot";
import { pdfFontCss, type PdfFont } from "~/lib/inventoryList";
import { deleteCacheFiles } from "~/native/files";

/**
 * Renders the card view to a PNG of exactly `size` pixels and opens the share sheet with it and the text (which
 * carries the public link). The temporary image is released once the sheet closes.
 */
export async function shareCardImage(view: RefObject<ComponentRef<typeof View> | null>, size: { width: number; height: number }, text: string): Promise<void> {
  const uri = await captureRef(view, { format: "png", width: size.width, height: size.height, result: "tmpfile" });
  try {
    await Share.share({ url: uri, message: text });
  } finally {
    releaseCapture(uri);
  }
}

/** Prints the HTML to an A4 PDF and shares the file; the PDF is deleted from the cache afterwards. */
export async function sharePdf(html: string, title: string): Promise<void> {
  const { uri } = await printToFileAsync({ html, width: 595, height: 842 });
  try {
    await shareAsync(uri, { mimeType: "application/pdf", UTI: "com.adobe.pdf", dialogTitle: title });
  } finally {
    void deleteCacheFiles([uri]);
  }
}

const PDF_FONTS = [
  { family: "Funnel Sans", weight: 400, module: FunnelSans_400Regular },
  { family: "Funnel Sans", weight: 500, module: FunnelSans_500Medium },
  { family: "Funnel Display", weight: 600, module: FunnelDisplay_600SemiBold },
] as const;
let fontCss: Promise<string> | null = null;

/**
 * The app's own font files (bundled with the app), read once and inlined into the PDF as data URIs: the print
 * view never fetches a font. If reading fails the PDF uses the system sans instead.
 */
export function loadPdfFontCss(): Promise<string> {
  fontCss ??= Promise.all(
    PDF_FONTS.map(async (f): Promise<PdfFont> => {
      const [asset] = await Asset.loadAsync(f.module);
      const base64 = await readAsStringAsync(asset!.localUri ?? asset!.uri, { encoding: EncodingType.Base64 });
      return { family: f.family, weight: f.weight, base64 };
    }),
  ).then(pdfFontCss, () => {
    fontCss = null;
    return "";
  });
  return fontCss;
}

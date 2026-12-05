import { printToFileAsync } from "expo-print";
import { shareAsync } from "expo-sharing";
import type { ComponentRef, RefObject } from "react";
import { Share, type View } from "react-native";
import { captureRef, releaseCapture } from "react-native-view-shot";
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

import type { ComponentRef, RefObject } from "react";
import { Share, type View } from "react-native";

// The web demo build shows the previews only: capturing a view needs html2canvas, printing a native print
// pipeline. Sharing falls back to the text (with the link) where the browser can share at all.

export async function shareCardImage(_view: RefObject<ComponentRef<typeof View> | null>, _size: { width: number; height: number }, text: string): Promise<void> {
  await Share.share({ message: text });
}

export async function sharePdf(_html: string, _title: string): Promise<void> {}

export async function loadPdfFontCss(): Promise<string> {
  return "";
}

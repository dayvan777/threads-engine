import type { SFSymbol } from "expo-symbols";

/** The SF Symbols the app uses (expo-symbols on iOS; the web build draws matching outlines, see SFIcon.web.tsx). */
export const SYMBOLS = [
  "shippingbox", "list.bullet", "person.2", "viewfinder",
  "square.and.arrow.up", "ellipsis", "magnifyingglass", "plus", "minus", "xmark", "checkmark", "chevron.right",
  "lock.fill", "camera.fill", "questionmark.circle", "doc.text", "calendar", "photo.on.rectangle", "flashlight.on.fill",
  "trash", "pencil", "arrow.right.arrow.left", "checkmark.circle", "arrow.counterclockwise",
  "chevron.left", "shield", "mappin",
] as const satisfies readonly SFSymbol[];

export type SymbolName = (typeof SYMBOLS)[number];

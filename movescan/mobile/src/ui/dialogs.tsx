import { ActionSheetIOS, Alert } from "react-native";

export type Action = { label: string; destructive?: boolean; onPress: () => void };

/** The system action sheet. */
export function showActions(o: { title?: string; actions: Action[]; cancel: string }): void {
  const destructive = o.actions.findIndex((a) => a.destructive);
  ActionSheetIOS.showActionSheetWithOptions(
    {
      ...(o.title ? { title: o.title } : {}),
      options: [...o.actions.map((a) => a.label), o.cancel],
      cancelButtonIndex: o.actions.length,
      ...(destructive >= 0 ? { destructiveButtonIndex: destructive } : {}),
    },
    (i) => o.actions[i]?.onPress(),
  );
}

/** The system text prompt (rename, a new room). */
export function askText(o: { title: string; message?: string; initial?: string; ok: string; cancel: string; onDone: (text: string) => void }): void {
  Alert.prompt(
    o.title,
    o.message,
    [
      { text: o.cancel, style: "cancel" },
      { text: o.ok, isPreferred: true, onPress: (v?: string) => o.onDone(v ?? "") },
    ],
    "plain-text",
    o.initial,
  );
}

/** The system alert with a cancel and one action. */
export function confirmAction(o: { title: string; message?: string; ok: string; cancel: string; destructive?: boolean; onOk: () => void }): void {
  Alert.alert(o.title, o.message, [
    { text: o.cancel, style: "cancel" },
    { text: o.ok, style: o.destructive ? "destructive" : "default", onPress: o.onOk },
  ]);
}

/** Renders the web's action sheet; nothing on iOS (the system draws its own). */
export function DialogHost() {
  return null;
}

import { useSyncExternalStore } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, fonts } from "~/theme";

export type Action = { label: string; destructive?: boolean; onPress: () => void };
type Sheet = { title?: string; actions: Action[]; cancel: string } | null;

let current: Sheet = null;
const listeners = new Set<() => void>();
const set = (s: Sheet) => {
  current = s;
  for (const l of listeners) l();
};

/** Web stand-in for the iOS action sheet: the same grouped list and a separate cancel. */
export function showActions(o: { title?: string; actions: Action[]; cancel: string }): void {
  set(o);
}

export function askText(o: { title: string; message?: string; initial?: string; ok: string; cancel: string; onDone: (text: string) => void }): void {
  const v = window.prompt([o.title, o.message].filter(Boolean).join("\n"), o.initial ?? "");
  if (v !== null) o.onDone(v);
}

export function confirmAction(o: { title: string; message?: string; ok: string; cancel: string; destructive?: boolean; onOk: () => void }): void {
  if (window.confirm([o.title, o.message].filter(Boolean).join("\n\n"))) o.onOk();
}

export function DialogHost() {
  const sheet = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
  );
  if (!sheet) return null;
  const pick = (a?: Action) => {
    set(null);
    a?.onPress();
  };
  return (
    <View style={styles.wrap}>
      <Pressable style={styles.backdrop} onPress={() => pick()} accessibilityRole="button" accessibilityLabel={sheet.cancel} />
      <View style={styles.sheet}>
        <View style={styles.group}>
          {sheet.title ? <Text style={styles.title}>{sheet.title}</Text> : null}
          {sheet.actions.map((a, i) => (
            <Pressable key={a.label} accessibilityRole="button" onPress={() => pick(a)}
              style={({ pressed }) => [styles.item, (i > 0 || !!sheet.title) && styles.line, pressed && styles.pressed]}>
              <Text style={[styles.label, a.destructive && styles.destructive]}>{a.label}</Text>
            </Pressable>
          ))}
        </View>
        <Pressable accessibilityRole="button" onPress={() => pick()} style={({ pressed }) => [styles.group, styles.item, pressed && styles.pressed]}>
          <Text style={[styles.label, styles.cancel]}>{sheet.cancel}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { ...StyleSheet.absoluteFill, justifyContent: "flex-end", zIndex: 100 },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.backdrop },
  sheet: { padding: 8, paddingBottom: 30, gap: 8 },
  group: { borderRadius: 14, backgroundColor: "rgba(250,249,247,0.97)", overflow: "hidden" },
  title: { textAlign: "center", paddingVertical: 14, fontFamily: fonts.sans500, fontSize: 13, color: colors.ink2 },
  item: { minHeight: 57, alignItems: "center", justifyContent: "center" },
  line: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.sep },
  pressed: { backgroundColor: colors.fill },
  label: { fontFamily: fonts.sans500, fontSize: 19, color: colors.ink },
  destructive: { color: colors.red },
  cancel: { fontFamily: fonts.sans600 },
});

import type { ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, fonts, space } from "~/theme";
import { GlassButton } from "./GlassButton";

/**
 * The content of a native form sheet (the route is presented with `presentation: "formSheet"`): a glass close
 * button, a centred title, the body and an optional footer pinned to the bottom. `fit` sheets size to their
 * content; `large` ones fill the large detent and scroll.
 */
export function SheetScreen({ title, closeLabel, onClose, children, footer, size = "fit" }: {
  title: string;
  closeLabel: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  size?: "fit" | "large";
}) {
  const insets = useSafeAreaInsets();
  const head = (
    <View style={styles.head}>
      <GlassButton icon="xmark" label={closeLabel} onPress={onClose} iconSize={16} style={styles.close} />
      <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>{title}</Text>
    </View>
  );
  const foot = footer ? <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, space.lg) }]}>{footer}</View> : null;
  if (size === "large") {
    return (
      <View style={styles.large}>
        {head}
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
          {children}
        </ScrollView>
        {foot}
      </View>
    );
  }
  return (
    <View style={[styles.fit, !footer && { paddingBottom: Math.max(insets.bottom, space.lg) }]}>
      {head}
      <View style={styles.body}>{children}</View>
      {foot}
    </View>
  );
}

export const sheetStyles = StyleSheet.create({
  /** The sheet's own background, also set as the route's contentStyle. */
  bg: { backgroundColor: colors.bg },
});

const styles = StyleSheet.create({
  fit: { backgroundColor: colors.bg },
  large: { flex: 1, backgroundColor: colors.bg },
  head: { height: 44, marginTop: 14, marginHorizontal: space.lg, alignItems: "center", justifyContent: "center" },
  close: { position: "absolute", left: 0, top: 0 },
  title: { fontFamily: fonts.sans600, fontSize: 17, color: colors.ink, maxWidth: "70%" },
  body: { paddingHorizontal: space.lg, paddingTop: space.lg, gap: space.lg },
  footer: { paddingHorizontal: space.lg, paddingTop: space.md },
});

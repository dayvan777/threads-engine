import type { ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { colors, fonts, space } from "~/theme";
import { GlassButton } from "./GlassButton";

/**
 * Web stand-in for the native form sheet: the route is a transparent modal, so the screen below stays visible
 * behind a dim; the sheet rises from the bottom with the same header, body and footer as on iOS.
 */
export function SheetScreen({ title, closeLabel, onClose, children, footer, size = "fit" }: {
  title: string;
  closeLabel: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  size?: "fit" | "large";
}) {
  return (
    <View style={styles.wrap}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityRole="button" accessibilityLabel={closeLabel} />
      <View style={[styles.panel, size === "large" ? styles.large : styles.fit]} accessibilityViewIsModal>
        <View style={styles.grabber} />
        <View style={styles.head}>
          <GlassButton icon="xmark" label={closeLabel} onPress={onClose} iconSize={16} style={styles.close} />
          <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>{title}</Text>
        </View>
        <ScrollView style={size === "large" ? styles.flex : undefined} contentContainerStyle={styles.body}>{children}</ScrollView>
        {footer ? <View style={styles.footer}>{footer}</View> : null}
      </View>
    </View>
  );
}

export const sheetStyles = StyleSheet.create({ bg: { backgroundColor: "transparent" } });

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: "flex-end" },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(0,0,0,0.28)" },
  panel: {
    backgroundColor: colors.bg,
    borderTopLeftRadius: 38,
    borderTopRightRadius: 38,
    boxShadow: "0 -10px 40px rgba(0,0,0,0.15)",
    overflow: "hidden",
  },
  fit: { maxHeight: "92%", paddingBottom: 34 },
  large: { position: "absolute", top: 66, left: 0, right: 0, bottom: 0 },
  flex: { flex: 1 },
  grabber: { position: "absolute", top: 6, alignSelf: "center", width: 36, height: 5, borderRadius: 3, backgroundColor: "rgba(0,0,0,0.18)" },
  head: { height: 44, marginTop: 14, marginHorizontal: space.lg, alignItems: "center", justifyContent: "center" },
  close: { position: "absolute", left: 0, top: 0 },
  title: { fontFamily: fonts.sans600, fontSize: 17, color: colors.ink },
  body: { paddingHorizontal: space.lg, paddingTop: space.lg, gap: space.lg },
  footer: { paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: 34 },
});

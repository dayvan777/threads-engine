import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, space } from "~/theme";

/** Sticky bottom bar on white for the screen's main action. */
export function Footer({ children, line }: { children: ReactNode; /** A hairline above it, when content scrolls under it. */ line?: boolean }) {
  const insets = useSafeAreaInsets();
  return <View style={[styles.footer, line && styles.line, { paddingBottom: Math.max(insets.bottom, space.lg) }]}>{children}</View>;
}

const styles = StyleSheet.create({
  footer: { paddingHorizontal: space.xl, paddingTop: space.md, backgroundColor: colors.paper, gap: space.sm },
  line: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
});

import type { ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, space, type } from "~/theme";

/**
 * A plain end-of-scan screen: title, body, then whatever belongs to this scan and the actions, top-aligned under
 * the status bar (no brand header). It scrolls when the keyboard or large text makes it taller than the screen.
 */
export function StatusScreen({ title, body, bodyRole, children, footer }: {
  title: string;
  body: string;
  bodyRole?: "alert";
  children?: ReactNode;
  /** Pinned below the scroll area (the screen's buttons). */
  footer?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + space.x5 }]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets
      >
        <Text style={type.title} accessibilityRole="header">{title}</Text>
        <Text style={[type.lead, styles.lead]} accessibilityRole={bodyRole}>{body}</Text>
        {children}
      </ScrollView>
      {footer ? <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, space.lg) }]}>{footer}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.coal950 },
  content: { flexGrow: 1, paddingHorizontal: space.xl, paddingBottom: space.xxl },
  lead: { marginTop: space.md },
  footer: { paddingHorizontal: space.xl, paddingTop: space.md, gap: space.xs, backgroundColor: colors.coal950 },
});

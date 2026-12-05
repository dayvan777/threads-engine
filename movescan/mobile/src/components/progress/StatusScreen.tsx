import type { LucideIcon } from "lucide-react-native";
import type { ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TopBar } from "~/components/TopBar";
import { colors, space, type } from "~/theme";

/**
 * The structure of the web Failed / QueuedEmailForm screens: a sand outline icon, the title, the body and then
 * the actions, as one block. The block sits a little above the middle of the screen (the bottom inset is
 * larger), so a short message reads as deliberate instead of leaving a void below it. It scrolls when the
 * keyboard or large text makes it taller than the screen.
 */
export function StatusScreen({
  brand,
  icon: IconComponent,
  title,
  body,
  bodyRole,
  children,
}: {
  brand: string;
  icon: LucideIcon;
  title: string;
  body: string;
  bodyRole?: "alert";
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.screen}>
      <TopBar brand={brand} />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom, space.lg) + 88 }]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
      >
        <IconComponent size={48} color={colors.sand} strokeWidth={1.5} accessible={false} />
        <Text style={[type.title, styles.title]} accessibilityRole="header">{title}</Text>
        <Text style={[type.lead, styles.lead]} accessibilityRole={bodyRole}>{body}</Text>
        <View style={styles.actions}>{children}</View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.coal950 },
  content: { flexGrow: 1, justifyContent: "center", paddingHorizontal: space.xl, paddingTop: space.xxl },
  title: { marginTop: space.xl },
  lead: { marginTop: space.md },
  actions: { marginTop: space.x3, gap: space.sm },
});

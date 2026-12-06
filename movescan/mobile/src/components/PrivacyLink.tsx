import { Linking, Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from "react-native";
import type { Locale } from "@/domain/funFacts";
import { privacyUrl } from "~/lib/config";
import { colors, fonts, hit } from "~/theme";

/** Opens the web privacy policy in the browser; hidden when the build has no API URL. */
export function PrivacyLink({ label, locale, style }: { label: string; locale: Locale; style?: StyleProp<ViewStyle> }) {
  const url = privacyUrl(locale);
  if (!url) return null;
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={label}
      onPress={() => void Linking.openURL(url).catch(() => {})}
      hitSlop={4}
      style={({ pressed }) => [styles.link, pressed && styles.pressed, style]}
    >
      <Text style={styles.text}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: { minHeight: hit, justifyContent: "center", alignSelf: "flex-start" },
  pressed: { opacity: 0.6 },
  text: { fontFamily: fonts.sans500, fontSize: 15, color: colors.ink, textDecorationLine: "underline" },
});

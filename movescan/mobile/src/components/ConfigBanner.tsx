import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, fonts } from "~/theme";

/** Development builds only: a red strip that cannot be missed when the API URL is not configured. */
export function ConfigBanner() {
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="none" style={[styles.banner, { paddingTop: insets.top + 4 }]} accessibilityRole="alert">
      <Text style={styles.text}>EXPO_PUBLIC_API_URL is not set. Every scan will fail with "config".</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { position: "absolute", top: 0, left: 0, right: 0, paddingBottom: 6, paddingHorizontal: 12, backgroundColor: colors.danger, zIndex: 1000 },
  text: { fontFamily: fonts.sans600, fontSize: 13, color: colors.coal950, textAlign: "center" },
});

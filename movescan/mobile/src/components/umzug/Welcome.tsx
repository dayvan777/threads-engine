import { Stack, useRouter } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useScan } from "~/scan/ScanProvider";
import { colors, space, type } from "~/theme";
import { Button } from "~/ui/Button";
import { ObjectImage } from "~/ui/ObjectImage";
import { SFIcon } from "~/ui/SFIcon";

/**
 * Before the first scan: the flat as a cutaway object, the promise, "Wohnung filmen" (consent, then the camera)
 * and "Beispiel ansehen", and the privacy line.
 */
export function Welcome() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useScan();
  const w = t.app.welcome;
  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 30 }]} bounces={false}>
        <ObjectImage name="flat" width={346} style={styles.flat} />
        <Text style={[type.title, styles.title]} accessibilityRole="header">{w.title}</Text>
        <Text style={[type.lead, styles.lead]}>{w.lead}</Text>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, space.sm) + 4 }]}>
        <Button label={w.cta} icon="camera.fill" onPress={() => router.push({ pathname: "/consent", params: { next: "capture" } })} />
        <Button variant="plain" label={w.example} onPress={() => router.push("/example")} style={styles.example} />
        <View style={styles.private}>
          <SFIcon name="lock.fill" size={12} color={colors.ink2} />
          <Text style={type.caption}>{w.private}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.card },
  content: { paddingHorizontal: 24, paddingBottom: space.lg },
  flat: { alignSelf: "center", maxWidth: "100%" },
  title: { marginTop: 30 },
  lead: { marginTop: 12, paddingRight: 6 },
  footer: { paddingHorizontal: space.xl, paddingTop: space.sm },
  example: { marginTop: 6 },
  private: { marginTop: 14, flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 5 },
});

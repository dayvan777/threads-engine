import { Redirect, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BrandMark } from "~/components/BrandMark";
import { Button } from "~/components/Button";
import { Icon } from "~/components/Icon";
import { PrivacyLink } from "~/components/PrivacyLink";
import { useScan } from "~/scan/ScanProvider";
import { colors, radius, space, type } from "~/theme";

/** Welcome and consent in one screen; "Weiter" opens the camera. */
export default function WelcomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t, locale, state, accept } = useScan();
  const [checked, setChecked] = useState(false);

  // A scan already under way (or restored after a relaunch) continues where it is.
  if (state.k !== "consent" && state.k !== "capture") return <Redirect href="/scan/progress" />;

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + space.md }]}>
        <BrandMark label={t.brand} />
        <Text style={[type.title, styles.title]} accessibilityRole="header">{t.app.welcome.title}</Text>
        <Text style={[type.lead, styles.lead]}>{t.app.welcome.lead}</Text>

        <Text style={[type.heading, styles.section]} accessibilityRole="header">{t.scan.consentTitle}</Text>
        <View style={styles.points}>
          {t.scan.consentPoints.map((p) => (
            <View key={p} style={styles.point}>
              <View style={styles.pointIcon}><Icon name="check" size={20} color={colors.sand} /></View>
              <Text style={[type.body, styles.pointText]}>{p}</Text>
            </View>
          ))}
        </View>

        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked }}
          onPress={() => setChecked((v) => !v)}
          style={[styles.check, checked && styles.checkOn]}
        >
          <View style={[styles.box, checked && styles.boxOn]}>
            {checked ? <Icon name="check" size={16} color={colors.coal950} strokeWidth={2.5} /> : null}
          </View>
          <Text style={[type.body, styles.flex]}>{t.scan.consentCheck}</Text>
        </Pressable>
        <PrivacyLink label={t.app.privacyLink} locale={locale} style={styles.privacy} />
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + space.lg }]}>
        <Button
          label={t.scan.consentCta}
          disabled={!checked}
          onPress={() => {
            accept();
            router.push("/scan/capture");
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.coal950 },
  content: { flexGrow: 1, paddingHorizontal: space.xl, paddingBottom: space.xxl },
  title: { marginTop: space.x4 },
  lead: { marginTop: space.lg },
  section: { marginTop: space.x4 },
  points: { marginTop: space.lg, gap: space.lg },
  point: { flexDirection: "row", gap: space.md },
  pointIcon: { paddingTop: 2 },
  pointText: { flex: 1, color: colors.soft },
  check: {
    marginTop: space.x3,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.coal800,
  },
  checkOn: { borderColor: "rgba(232,189,140,0.6)" },
  box: {
    width: 22,
    height: 22,
    marginTop: 1,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.muted,
    alignItems: "center",
    justifyContent: "center",
  },
  boxOn: { backgroundColor: colors.sand, borderColor: colors.sand },
  flex: { flex: 1 },
  privacy: { marginTop: space.md },
  footer: {
    paddingHorizontal: space.xl,
    paddingTop: space.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    backgroundColor: colors.coal950,
  },
});

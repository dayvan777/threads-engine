import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Checkbox } from "~/components/Checkbox";
import { PrivacyLink } from "~/components/PrivacyLink";
import { useScan } from "~/scan/ScanProvider";
import { colors, space, type } from "~/theme";
import { Button } from "~/ui/Button";
import { SheetScreen } from "~/ui/SheetScreen";
import { SFIcon } from "~/ui/SFIcon";

type Next = "capture" | "photos";

/**
 * Before any new material is uploaded: the three facts (AI provider and country, the video stays here, what not
 * to film), then consent. `next=capture` opens the camera (a result on this phone is replaced); `next=photos`
 * returns to the analysing screen, which opens the photo library.
 */
export default function ConsentScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ next?: string }>();
  const next: Next = params.next === "photos" ? "photos" : "capture";
  const { t, locale, state, reset, accept, grantConsent } = useScan();
  const [checked, setChecked] = useState(false);
  const close = () => (router.canGoBack() ? router.back() : router.replace("/"));

  async function onContinue() {
    if (next === "photos") {
      grantConsent("photos");
      return router.dismissTo({ pathname: "/scan/progress", params: { consented: "photos" } });
    }
    if (state.k !== "consent") await reset();
    accept();
    router.replace("/scan/capture");
  }

  return (
    <SheetScreen
      title={t.scan.consentTitle}
      closeLabel={t.editor.cancel}
      onClose={close}
      footer={<Button label={t.scan.consentCta} icon={next === "capture" ? "camera.fill" : undefined} disabled={!checked} onPress={() => void onContinue()} />}
    >
      <View style={styles.points}>
        {t.scan.consentPoints.map((p, i) => (
          <View key={p} style={[styles.point, i > 0 && styles.sep]}>
            <View style={styles.icon}><SFIcon name="checkmark" size={14} color={colors.white} weight="bold" /></View>
            <Text style={[type.body, styles.flex]}>{p}</Text>
          </View>
        ))}
      </View>
      <Checkbox checked={checked} label={t.scan.consentCheck} onChange={setChecked} />
      <PrivacyLink label={t.app.privacyLink} locale={locale} style={styles.privacy} />
    </SheetScreen>
  );
}

const styles = StyleSheet.create({
  points: { borderRadius: 26, backgroundColor: colors.card, paddingHorizontal: 16 },
  point: { flexDirection: "row", gap: 12, paddingVertical: 14, alignItems: "flex-start" },
  sep: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.sep },
  icon: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.ink, alignItems: "center", justifyContent: "center", marginTop: -1 },
  flex: { flex: 1 },
  privacy: { marginTop: -space.sm, marginLeft: 4 },
});

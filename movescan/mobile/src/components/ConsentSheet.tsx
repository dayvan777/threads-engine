import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Button } from "~/components/Button";
import { Icon } from "~/components/Icon";
import { PrivacyLink } from "~/components/PrivacyLink";
import { Sheet } from "~/components/Sheet";
import { useScan } from "~/scan/ScanProvider";
import { colors, fonts, radius, space, type } from "~/theme";

/** The three facts before the camera (AI provider and country, the video stays here, what not to film), then consent. */
export function ConsentSheet({ onClose, onContinue }: { onClose: () => void; onContinue: () => void }) {
  const { t, locale } = useScan();
  const [checked, setChecked] = useState(false);
  return (
    <Sheet onDismiss={onClose} dismissLabel={t.editor.cancel}>
      <Text style={type.sheetTitle} accessibilityRole="header">{t.scan.consentTitle}</Text>
      <View style={styles.points}>
        {t.scan.consentPoints.map((p) => (
          <View key={p} style={styles.point}>
            <View style={styles.pointIcon}><Icon name="check" size={18} color={colors.sand} /></View>
            <Text style={styles.pointText}>{p}</Text>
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
        <Text style={styles.checkText}>{t.scan.consentCheck}</Text>
      </Pressable>
      <PrivacyLink label={t.app.privacyLink} locale={locale} style={styles.privacy} />
      <Button label={t.scan.consentCta} disabled={!checked} onPress={onContinue} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  points: { gap: space.md },
  point: { flexDirection: "row", gap: space.md },
  pointIcon: { paddingTop: 2 },
  pointText: { flex: 1, fontFamily: fonts.sans400, fontSize: 16, lineHeight: 22, color: colors.soft },
  check: {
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
  box: { width: 22, height: 22, marginTop: 1, borderRadius: 6, borderWidth: 1.5, borderColor: colors.muted, alignItems: "center", justifyContent: "center" },
  boxOn: { backgroundColor: colors.sand, borderColor: colors.sand },
  checkText: { flex: 1, fontFamily: fonts.sans400, fontSize: 16, lineHeight: 22, color: colors.cream },
  privacy: { marginTop: -space.sm },
});

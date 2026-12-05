import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { fmt, formatNumber } from "@/lib/i18n";
import { BrandMark } from "~/components/BrandMark";
import { Button } from "~/components/Button";
import { Icon } from "~/components/Icon";
import { PrivacyLink } from "~/components/PrivacyLink";
import { Sheet } from "~/components/Sheet";
import { LaderaumBar } from "~/components/result/LaderaumBar";
import { exampleResult } from "~/lib/example";
import { laderaum } from "~/lib/laderaum";
import { useScan } from "~/scan/ScanProvider";
import { colors, fonts, radius, space, type } from "~/theme";

/**
 * Welcome: the product's own output as the hero (the Laderaum of the sample flat, labelled "Beispiel"), the
 * promise, "Wohnung filmen" (consent sheet, then the camera) and "Beispiel ansehen" (the example result).
 */
export default function WelcomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t, locale, state, accept } = useScan();
  const params = useLocalSearchParams<{ start?: string }>();
  const [consent, setConsent] = useState(false);
  const sample = useMemo(() => exampleResult(locale), [locale]);
  const bar = useMemo(() => laderaum(sample.items, sample.totals), [sample]);
  const w = t.app.welcome;

  // "Eigene Wohnung filmen" on the example comes back here to the consent sheet.
  useEffect(() => {
    if (params.start !== "1") return;
    setConsent(true);
    router.setParams({ start: undefined });
  }, [params.start, router]);

  // A scan already under way (or restored after a relaunch) continues where it is.
  if (state.k !== "consent" && state.k !== "capture") return <Redirect href="/scan/progress" />;

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + space.md }]}>
        <BrandMark label={t.brand} />
        <Text style={[type.title, styles.title]} accessibilityRole="header">{w.title}</Text>
        <Text style={[type.lead, styles.lead]}>{w.lead}</Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={w.example}
          onPress={() => router.push("/example")}
          style={({ pressed }) => [styles.sample, pressed && styles.pressed]}
        >
          <Text style={styles.sampleHead}>
            <Text style={styles.sampleTag}>{w.sample}</Text>
            {"  "}
            {fmt(w.sampleFlat, { n: sample.totals.itemCount })}
          </Text>
          <Text style={styles.volume}>
            {formatNumber(sample.totals.volumeM3, locale)}
            <Text style={styles.unit}> m³</Text>
          </Text>
          <View style={styles.bar}>
            <LaderaumBar model={bar} t={t} locale={locale} delay={300} />
          </View>
          <View style={styles.sampleFoot}>
            <Text style={styles.sampleCrew}>
              {fmt(t.app.result.effort, { helpers: sample.totals.helpers, hours: formatNumber(sample.totals.crewHours, locale) })}
            </Text>
            <Text style={styles.samplePrice}>
              {formatNumber(sample.priceGuide.lowEur, locale, 0)}–{formatNumber(sample.priceGuide.highEur, locale, 0)} €
            </Text>
          </View>
        </Pressable>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + space.sm }]}>
        <Button label={w.cta} onPress={() => setConsent(true)} />
        <Button variant="text" label={w.example} labelStyle={styles.exampleLabel} onPress={() => router.push("/example")} />
      </View>

      {consent ? (
        <ConsentSheet
          onClose={() => setConsent(false)}
          onContinue={() => {
            setConsent(false);
            accept();
            router.push("/scan/capture");
          }}
        />
      ) : null}
    </View>
  );
}

/** The three facts before the camera (AI provider and country, the video stays here, what not to film), then consent. */
function ConsentSheet({ onClose, onContinue }: { onClose: () => void; onContinue: () => void }) {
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

const tabular = { fontVariant: ["tabular-nums" as const] };
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.coal950 },
  content: { flexGrow: 1, paddingHorizontal: space.xl, paddingBottom: space.xl },
  pressed: { opacity: 0.75 },
  sample: {
    marginTop: space.x3,
    padding: space.xl,
    paddingBottom: space.md,
    borderRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.14)",
  },
  sampleHead: { fontFamily: fonts.sans400, fontSize: 14, lineHeight: 19, color: colors.muted },
  sampleTag: { fontFamily: fonts.sans500, color: colors.sand },
  volume: { marginTop: space.sm, fontFamily: fonts.display600, fontSize: 52, lineHeight: 56, letterSpacing: -2, color: colors.cream, ...tabular },
  unit: { fontFamily: fonts.display500, fontSize: 24, letterSpacing: 0, color: "rgba(255,255,255,0.5)" },
  bar: { marginTop: space.lg },
  title: { marginTop: space.x4, fontSize: 36, lineHeight: 39 },
  sampleFoot: {
    marginTop: space.xs,
    paddingTop: space.md,
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: space.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  sampleCrew: { flexShrink: 1, fontFamily: fonts.sans400, fontSize: 15, lineHeight: 20, color: colors.soft, ...tabular },
  samplePrice: { fontFamily: fonts.display500, fontSize: 20, lineHeight: 24, color: colors.cream, ...tabular },
  lead: { marginTop: space.md },
  footer: { paddingHorizontal: space.xl, paddingTop: space.md, backgroundColor: colors.coal950 },
  exampleLabel: { color: colors.cream },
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

import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { fmt, formatNumber } from "@/lib/i18n";
import { BrandMark } from "~/components/BrandMark";
import { Button } from "~/components/Button";
import { ConsentSheet } from "~/components/ConsentSheet";
import { LaderaumBar } from "~/components/result/LaderaumBar";
import { effortText } from "~/lib/crew";
import { exampleResult } from "~/lib/example";
import { laderaum } from "~/lib/laderaum";
import { vehicleLadder } from "~/lib/ladder";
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
  const ladder = useMemo(() => vehicleLadder(sample.totals), [sample]);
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

        {/* The sample sits just above the buttons; on taller screens the space opens above it, not below. */}
        <View style={styles.spacer} />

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
          <Text style={styles.sampleSentence}>{fmt(t.app.result.ladder[ladder.sentence], { n: ladder.count })}</Text>
          <View style={styles.sampleFoot}>
            <Text style={styles.sampleCrew}>
              {effortText(t, sample.totals, locale)}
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

const tabular = { fontVariant: ["tabular-nums" as const] };
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.coal950 },
  content: { flexGrow: 1, paddingHorizontal: space.xl, paddingBottom: space.xl },
  pressed: { opacity: 0.75 },
  sample: {
    padding: space.xl,
    paddingBottom: space.md,
    borderRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.14)",
  },
  sampleHead: { fontFamily: fonts.sans400, fontSize: 14, lineHeight: 19, color: colors.muted },
  sampleTag: { fontFamily: fonts.sans500, color: colors.sand },
  volume: { marginTop: space.sm, fontFamily: fonts.display600, fontSize: 60, lineHeight: 64, letterSpacing: -2.4, color: colors.cream, ...tabular },
  unit: { fontFamily: fonts.display500, fontSize: 24, letterSpacing: 0, color: "rgba(255,255,255,0.5)" },
  bar: { marginTop: space.lg },
  title: { marginTop: space.x4, fontSize: 36, lineHeight: 39 },
  spacer: { flexGrow: 1, minHeight: space.x3 },
  sampleSentence: { marginTop: space.xs, marginBottom: space.md, fontFamily: fonts.sans400, fontSize: 15, lineHeight: 21, color: colors.soft },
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
});

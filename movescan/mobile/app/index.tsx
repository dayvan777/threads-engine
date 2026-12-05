import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BrandMark } from "~/components/BrandMark";
import { Button } from "~/components/Button";
import { ConsentSheet } from "~/components/ConsentSheet";
import { Footer } from "~/components/Footer";
import { VanHero } from "~/components/VanHero";
import { exampleResult } from "~/lib/example";
import { laderaum } from "~/lib/laderaum";
import { useScan } from "~/scan/ScanProvider";
import { colors, radius, space, type } from "~/theme";

/**
 * Welcome: the yellow block with the van loaded like the sample flat (the product's own output), the promise in
 * big ink type, then "Wohnung filmen" (consent sheet, then the camera) and "Beispiel ansehen" (the example result).
 */
export default function WelcomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { t, locale, state, accept } = useScan();
  const params = useLocalSearchParams<{ start?: string }>();
  const [consent, setConsent] = useState(false);
  const sample = useMemo(() => exampleResult(locale), [locale]);
  const load = useMemo(() => laderaum(sample.items, sample.totals), [sample]);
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
      <ScrollView contentContainerStyle={styles.content} bounces={false}>
        <View style={[styles.block, { paddingTop: insets.top + space.sm }]}>
          <View style={styles.brand}>
            <BrandMark label={t.brand} />
          </View>
          <VanHero model={load} t={t} locale={locale} width={width} maxHeight={height < 760 ? 230 : undefined} pad={22} delay={250} free={false} />
        </View>
        <Text style={[type.title, styles.title]} accessibilityRole="header">{w.title}</Text>
        <Text style={[type.lead, styles.lead]}>{w.lead}</Text>
      </ScrollView>

      <Footer>
        <Button label={w.cta} onPress={() => setConsent(true)} />
        <Button variant="secondary" label={w.example} onPress={() => router.push("/example")} />
      </Footer>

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

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  content: { flexGrow: 1, paddingBottom: space.lg },
  block: { backgroundColor: colors.yellow, borderBottomLeftRadius: radius.block, borderBottomRightRadius: radius.block, paddingBottom: space.sm },
  brand: { paddingHorizontal: space.xl, paddingTop: space.xs, paddingBottom: space.sm },
  title: { marginTop: space.xxl, paddingHorizontal: space.xl, fontSize: 42, lineHeight: 42, letterSpacing: -1.3 },
  lead: { marginTop: space.md, paddingHorizontal: space.xl },
});

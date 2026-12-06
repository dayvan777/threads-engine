import { useRouter } from "expo-router";
import { useMemo } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { roomTotals } from "@/domain/rooms";
import { fmt, formatNumber } from "@/lib/i18n";
import { HeroCard } from "~/components/umzug/HeroCard";
import { PriceRow } from "~/components/umzug/PriceRow";
import { itemsText } from "~/lib/crew";
import { exampleResult } from "~/lib/example";
import { objectForRoom } from "~/lib/objects";
import { useScan } from "~/scan/ScanProvider";
import { colors, fonts, space, tabular, type } from "~/theme";
import { Button } from "~/ui/Button";
import { GlassButton } from "~/ui/GlassButton";
import { ObjectImage } from "~/ui/ObjectImage";

/**
 * "Beispiel ansehen": Mein Umzug for a sample flat, computed on the phone and marked "Beispiel". It never calls
 * the API and has no editing, sharing or plan; its button starts filming the user's own flat.
 */
export default function ExampleScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t, locale } = useScan();
  const { items, totals, priceGuide } = useMemo(() => exampleResult(locale), [locale]);
  const rooms = useMemo(() => roomTotals(items), [items]);
  const m = t.app.mein;
  const back = () => (router.canGoBack() ? router.back() : router.replace("/"));
  return (
    <View style={styles.screen}>
      <View style={[styles.head, { paddingTop: Math.max(insets.top, 14) }]}>
        <GlassButton icon="xmark" label={m.close} onPress={back} iconSize={16} />
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{m.example}</Text>
        </View>
        <View style={styles.spacer} />
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={type.largeTitle} accessibilityRole="header">{m.exampleTitle}</Text>
        <Text style={[type.sub, styles.sub]}>
          {fmt(m.exampleSub, { items: itemsText(t, totals.itemCount), kg: formatNumber(totals.weightKg, locale, 0) })}
        </Text>
        <View style={styles.cards}>
          <HeroCard items={items} totals={totals} t={t} locale={locale} />
          <PriceRow guide={priceGuide} t={t} locale={locale} />
          <View style={styles.rooms}>
            {rooms.map((r, i) => (
              <View key={r.room} style={styles.room} accessible accessibilityLabel={`${r.room}, ${itemsText(t, r.count)}, ${formatNumber(r.vol, locale)} m³`}>
                {i > 0 ? <View style={styles.sep} /> : null}
                <View style={styles.thumb}>
                  <ObjectImage name={objectForRoom(r.room, items)} width={36} height={36} />
                </View>
                <View style={styles.flex}>
                  <Text style={type.bodyMedium}>{r.room}</Text>
                  <Text style={type.rowSub}>{itemsText(t, r.count)}</Text>
                </View>
                <Text style={styles.vol}>{`${formatNumber(r.vol, locale)} m³`}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, space.lg) }]}>
        <Button label={m.exampleCta} icon="camera.fill" onPress={() => router.replace({ pathname: "/consent", params: { next: "capture" } })} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: space.lg, paddingBottom: 6 },
  badge: { height: 28, paddingHorizontal: 12, borderRadius: 14, justifyContent: "center", backgroundColor: colors.kraftTrack },
  badgeText: { fontFamily: fonts.sans600, fontSize: 14, color: colors.kraft },
  spacer: { width: 44 },
  content: { paddingHorizontal: space.lg, paddingTop: 6, paddingBottom: space.xxl },
  sub: { marginTop: 2 },
  cards: { marginTop: space.lg, gap: 12 },
  rooms: { borderRadius: 26, backgroundColor: colors.card, paddingLeft: 16 },
  room: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 60, paddingRight: 16 },
  sep: { position: "absolute", top: 0, left: 48, right: 0, height: StyleSheet.hairlineWidth, backgroundColor: colors.sep },
  thumb: { width: 36, alignItems: "center" },
  flex: { flex: 1 },
  vol: { fontFamily: fonts.sans600, fontSize: 17, color: colors.ink, fontVariant: tabular },
  footer: { paddingHorizontal: space.lg, paddingTop: space.md },
});

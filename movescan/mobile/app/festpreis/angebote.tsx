import { useRouter } from "expo-router";
import { useEffect, useRef } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { floorText } from "@/client/festpreis";
import { fmt, formatNumber } from "@/lib/i18n";
import { Withdraw } from "~/components/festpreis/FestpreisCard";
import { OfferCard } from "~/components/festpreis/OfferCard";
import { useFestpreis } from "~/scan/FestpreisProvider";
import { useScan } from "~/scan/ScanProvider";
import { colors, fonts, space, type } from "~/theme";
import { GlassButton } from "~/ui/GlassButton";
import { ObjectImage } from "~/ui/ObjectImage";
import { SFIcon } from "~/ui/SFIcon";

/**
 * Screen A: "3 Festpreise". The move in one row, what every price includes, then the offers cheapest first, each with
 * one "Wählen" that opens the booking sheet.
 */
export default function AngeboteScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { state, locale } = useScan();
  const { ft, record, response, phase, refreshing, refresh, notice, clearNotice, canWithdraw } = useFestpreis();
  // the note about a changed offer is read here once; leaving the screen clears it
  useEffect(() => clearNotice, [clearNotice]);
  // withdrawn from here: the request is gone, back to Mein Umzug
  const had = useRef(!!record);
  useEffect(() => {
    if (record) had.current = true;
    else if (had.current && router.canGoBack()) router.back();
  }, [record, router]);
  const o = ft.offers;
  const offers = response?.offers ?? [];
  const totals = state.k === "done" ? state.result.totals : null;
  const n = offers.length;

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + space.xxl }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={colors.ink2} />}
      >
        <View style={styles.nav}>
          <GlassButton icon="chevron.left" label={o.back} onPress={() => router.back()} />
        </View>
        <Text style={[type.largeTitle, styles.title]} accessibilityRole="header">{fmt(n === 1 ? o.titleOne : o.title, { n })}</Text>
        <Text style={[type.lead, styles.sub]}>{o.sub}</Text>
        {notice ? <Text style={[styles.notice]} accessibilityRole="alert">{notice}</Text> : null}

        {record && totals ? (
          <Pressable accessibilityRole="button" onPress={() => router.navigate("/inventar")}
            style={({ pressed }) => [styles.summary, pressed && styles.pressed]}>
            <ObjectImage name="flat" width={50} />
            <View style={styles.flex}>
              <Text style={styles.summaryTitle}>{fmt(o.summary, { volume: formatNumber(totals.volumeM3, locale), floor: floorText(record.from, ft.floor) })}</Text>
              <Text style={type.sub}>{fmt(o.route, { from: record.from.plz, to: record.to.plz, n: totals.itemCount })}</Text>
            </View>
            <SFIcon name="chevron.right" size={13} color={colors.chevron} weight="bold" />
          </Pressable>
        ) : null}

        <Text style={styles.same}>
          {o.same} <Text style={styles.sameStrong}>{o.sameItems}</Text> {o.sorted}
        </Text>

        <View style={styles.offers}>
          {offers.map((offer) => (
            <OfferCard key={offer.id} offer={offer} ft={ft} locale={locale}
              onChoose={phase === "waiting" || phase === "ready" ? () => router.push({ pathname: "/festpreis/buchen", params: { offer: offer.id } }) : undefined} />
          ))}
        </View>
        {phase === "waiting" ? <Text style={[type.sub, styles.more]}>{o.waiting}</Text> : null}
        <Text style={[type.sub, styles.fixed]}>{o.fixed}</Text>
        {canWithdraw ? <View style={styles.withdraw}><Withdraw /></View> : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: space.lg },
  nav: { height: 44, marginBottom: 12, flexDirection: "row" },
  title: { marginHorizontal: 4 },
  sub: { marginHorizontal: 4, marginTop: 2 },
  summary: { marginTop: 18, flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: colors.card, borderRadius: 26, paddingVertical: 12, paddingLeft: 12, paddingRight: 16 },
  pressed: { backgroundColor: "#F8F7F5" },
  flex: { flex: 1 },
  summaryTitle: { fontFamily: fonts.sans600, fontSize: 17, lineHeight: 22, color: colors.ink },
  same: { marginTop: 16, marginHorizontal: 4, fontFamily: fonts.sans400, fontSize: 15, lineHeight: 20, color: colors.ink2 },
  sameStrong: { fontFamily: fonts.sans600, color: colors.ink },
  offers: { marginTop: 14, gap: 10 },
  more: { marginTop: 14, marginHorizontal: 4 },
  fixed: { marginTop: 16, marginHorizontal: 4 },
  notice: { marginTop: 14, marginHorizontal: 4, fontFamily: fonts.sans500, fontSize: 15, lineHeight: 20, color: colors.ink },
  withdraw: { marginTop: 12 },
});

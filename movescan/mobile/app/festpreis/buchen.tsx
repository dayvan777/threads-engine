import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { bookErrorText, bookingDays, cancellationText, eur, floorText, initialBookingDay, priceRows, todayBerlin } from "@/client/festpreis";
import { fmt, formatNumber } from "@/lib/i18n";
import { DateStrip } from "~/components/festpreis/DateStrip";
import { ApiError } from "~/lib/api";
import { Cancelled } from "~/lib/scanGuard";
import { OfferChangedError, useFestpreis } from "~/scan/FestpreisProvider";
import { usePlan } from "~/scan/PlanProvider";
import { useScan } from "~/scan/ScanProvider";
import { colors, fonts, space, tabular, type } from "~/theme";
import { Button } from "~/ui/Button";
import { haptics } from "~/ui/haptics";
import { ObjectImage } from "~/ui/ObjectImage";
import { SFIcon } from "~/ui/SFIcon";
import { SheetScreen } from "~/ui/SheetScreen";

/**
 * Screen B: booking one offer. The price, the day (inside the request window, from the firm's earliest day), the move
 * in two rows, the firm's breakdown, how payment works (nothing is paid in the app), that the firm's confirmation makes it
 * binding, the firm's own cancellation terms (or that they come with the confirmation), "Buchung anfragen".
 */
export default function BuchenScreen() {
  const router = useRouter();
  const { offer: offerId } = useLocalSearchParams<{ offer: string }>();
  const { state, locale } = useScan();
  const { ft, record, response, book } = useFestpreis();
  const { notes } = usePlan();
  const offer = response?.offers.find((o) => o.id === offerId);
  const b = ft.book;
  const days = useMemo(
    () => (record && offer ? bookingDays({ window: record.window, earliestDate: offer.earliestDate, today: todayBerlin(new Date()) }) : []),
    [record, offer],
  );
  const [day, setDay] = useState<string | null>(null);
  const chosen = day && days.includes(day) ? day : initialBookingDay(days, notes.movingDay);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!offer || !record || state.k !== "done") {
    return <SheetScreen title="" closeLabel={ft.form.close} onClose={() => router.back()}><View /></SheetScreen>;
  }
  const { totals, items } = state.result;
  const takeApart = items.reduce((n, it) => n + (it.needsDisassembly ? it.qty : 0), 0);
  const rows = priceRows(offer, b.lines, { volumeM3: totals.volumeM3, locale });
  const cancellation = cancellationText(offer, b);

  async function submit() {
    if (!chosen || !offer) return;
    setBusy(true);
    setError("");
    try {
      // FestpreisProvider makes the booked day the moving day of "Bis zum Umzug".
      await book(offer, chosen);
      haptics.success();
      router.dismissAll();
    } catch (e) {
      if (e instanceof Cancelled) return;
      // the offer changed under the sheet: the offers are reloaded and say so
      if (e instanceof OfferChangedError) return router.back();
      setError(bookErrorText(e instanceof ApiError ? e.code : "server", b.errors));
    } finally {
      setBusy(false);
    }
  }

  return (
    <SheetScreen
      title={fmt(b.title, { firm: offer.firm.name })}
      closeLabel={ft.form.close}
      onClose={() => router.back()}
      size="large"
      footer={
        <View style={styles.footer}>
          {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
          <Button label={b.submit} onPress={submit} busy={busy} disabled={!chosen || offer.expired} />
        </View>
      }
    >
      <View style={styles.hero}>
        <View style={styles.flex}>
          <Text style={styles.price} accessibilityRole="header">{eur(offer.totalEur, locale)}</Text>
          <Text style={type.sub}>{b.priceNote}</Text>
        </View>
        <ObjectImage name="van" width={128} />
      </View>

      <View style={styles.block}>
        <View style={styles.label}>
          <Text style={type.headline}>{b.date}</Text>
          <Text style={type.sub}>{b.sameDay}</Text>
        </View>
        <DateStrip days={days} value={chosen ?? ""} onChange={setDay} ft={ft} locale={locale} />
      </View>

      <View style={styles.card}>
        <View style={styles.detail}>
          <View style={styles.icon}><SFIcon name="mappin" size={18} color={colors.ink2} /></View>
          <View style={[styles.flex, styles.detailText]}>
            <Text style={type.headline}>{record.from.street} → {record.to.street}</Text>
            <Text style={type.sub}>{floorText(record.from, ft.floor)} → {floorText(record.to, ft.floor)}</Text>
          </View>
        </View>
        <View style={styles.detail}>
          <View style={styles.icon}><ObjectImage name="boxes" width={30} /></View>
          <View style={[styles.flex, styles.detailText, styles.sep]}>
            <Text style={type.headline}>{fmt(b.inventory, { volume: formatNumber(totals.volumeM3, locale), n: totals.itemCount })}</Text>
            <Text style={type.sub}>{takeApart > 0 ? fmt(b.inventorySub, { k: takeApart, b: totals.boxes }) : fmt(b.inventorySubBoxes, { b: totals.boxes })}</Text>
          </View>
        </View>
      </View>

      <View style={[styles.card, styles.lines]}>
        {rows.map((r, i) => (
          <View key={`${r.label}-${i}`} style={styles.line}>
            <Text style={[styles.lineLabel, styles.flex]}>{r.label}</Text>
            <Text style={styles.lineAmount}>{eur(r.amountEur, locale)}</Text>
          </View>
        ))}
        <View style={[styles.line, styles.total]}>
          <Text style={[styles.totalLabel, styles.flex]}>{b.lines.total}</Text>
          <Text style={styles.totalAmount}>{eur(offer.totalEur, locale)}</Text>
        </View>
      </View>

      <View style={styles.terms}>
        <Text style={type.sub}>{b.payment}</Text>
        <Text style={type.sub}>{fmt(b.binding, { firm: offer.firm.name })}</Text>
        {cancellation.title ? null : <Text style={type.sub}>{cancellation.body}</Text>}
      </View>
      {cancellation.title ? (
        <View style={[styles.card, styles.cancel]}>
          <Text style={type.headline}>{cancellation.title}</Text>
          <Text style={styles.cancelBody}>{cancellation.body}</Text>
        </View>
      ) : null}
    </SheetScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: { flexDirection: "row", alignItems: "center", gap: 8 },
  price: { fontFamily: fonts.display700, fontSize: 52, lineHeight: 56, letterSpacing: -1.8, color: colors.ink, fontVariant: tabular },
  block: { gap: 10 },
  label: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 8, marginHorizontal: 4 },
  card: { backgroundColor: colors.card, borderRadius: 26 },
  detail: { flexDirection: "row", alignItems: "center", gap: 12, paddingLeft: 14 },
  detailText: { paddingVertical: 12, paddingRight: 16 },
  sep: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.sep },
  icon: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.stepBg, alignItems: "center", justifyContent: "center" },
  lines: { paddingHorizontal: 16, paddingVertical: 8 },
  line: { flexDirection: "row", alignItems: "baseline", gap: 12, paddingVertical: 7 },
  lineLabel: { fontFamily: fonts.sans400, fontSize: 16, lineHeight: 21, color: colors.ink2 },
  lineAmount: { fontFamily: fonts.sans500, fontSize: 16, lineHeight: 21, color: colors.ink, fontVariant: tabular },
  total: { marginTop: 4, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.sep },
  totalLabel: { fontFamily: fonts.sans600, fontSize: 17, lineHeight: 22, color: colors.ink },
  totalAmount: { fontFamily: fonts.display700, fontSize: 22, lineHeight: 26, color: colors.ink, fontVariant: tabular },
  terms: { gap: 6, marginHorizontal: 4, marginBottom: space.sm },
  cancel: { paddingHorizontal: 16, paddingVertical: 12, gap: 4, marginBottom: space.sm },
  cancelBody: { fontFamily: fonts.sans400, fontSize: 16, lineHeight: 21, color: colors.ink },
  footer: { gap: 10 },
  error: { fontFamily: fonts.sans500, fontSize: 15, lineHeight: 20, color: colors.ink, textAlign: "center" },
});

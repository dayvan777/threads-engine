import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { eur, formatDay, offersTarget } from "@/client/festpreis";
import type { Locale } from "@/domain/funFacts";
import { fmt } from "@/lib/i18n";
import { useFestpreis } from "~/scan/FestpreisProvider";
import { colors, fonts, tabular, type } from "~/theme";
import { Cancelled } from "~/lib/scanGuard";
import { Button } from "~/ui/Button";
import { confirmAction } from "~/ui/dialogs";
import { ObjectImage } from "~/ui/ObjectImage";

/**
 * The Festpreis card on Mein Umzug, by where the request stands: the offer to ask (dolly), the honest wait (how many
 * prices are in, nothing more), no firm nearby or nothing left open (ask again), all in, or the booking (asked for,
 * confirmed by the firm, or cancelled). While the request is open it can be withdrawn.
 */
export function FestpreisCard({ locale, onRequest, onOffers }: { locale: Locale; onRequest: () => void; onOffers: () => void }) {
  const { ft, phase, response, record, booked, canWithdraw } = useFestpreis();

  if (phase === "booked" && booked) {
    const title = fmt(ft.booked[booked.status], { firm: booked.firm });
    const note = fmt(booked.status === "requested" ? ft.booked.requestedNote : booked.status === "confirmed" ? ft.booked.confirmedNote : ft.booked.cancelledNote, { firm: booked.firm });
    const when = fmt(ft.booked.when, { date: formatDay(booked.moveDate, locale, ft), price: eur(booked.totalEur, locale) });
    const cancelled = booked.status === "cancelled";
    return (
      <View style={styles.card}>
        <View style={styles.bookedRow} accessible accessibilityLabel={`${title}. ${when}. ${note}`} accessibilityLiveRegion="polite">
          <View style={styles.flex}>
            <Text style={type.headline}>{title}</Text>
            <Text style={[styles.bookedWhen, cancelled && styles.struck]}>{formatDay(booked.moveDate, locale, ft)}</Text>
            <Text style={[styles.bookedPrice, cancelled && styles.muted]}>{eur(booked.totalEur, locale)}</Text>
          </View>
          {cancelled ? null : <ObjectImage name="contract-lg" width={112} />}
        </View>
        <Text style={[type.sub, styles.note]}>{note}</Text>
        {cancelled ? <Button variant="secondary" label={ft.empty.renew} onPress={onRequest} style={styles.button} /> : null}
      </View>
    );
  }

  if (phase === "empty" || phase === "ended") {
    const empty = phase === "empty";
    return (
      <View style={styles.card}>
        <Text style={type.headline}>{empty ? ft.empty.title : ft.ended.title}</Text>
        <Text style={[type.sub, styles.gap]}>{empty ? ft.empty.body : ft.ended.body}</Text>
        {empty ? <Text style={[type.sub, styles.gap]}>{ft.empty.next}</Text> : null}
        <Button variant="secondary" label={ft.empty.renew} onPress={onRequest} style={styles.button} />
        {canWithdraw ? <Withdraw /> : null}
      </View>
    );
  }

  if (phase === "waiting" || phase === "ready") {
    const n = response?.offers.length ?? 0;
    const total = offersTarget(response?.offersExpected ?? record?.offersExpected ?? 0);
    const cheapest = response?.offers[0];
    const title = phase === "ready" ? fmt(n === 1 ? ft.ready.titleOne : ft.ready.title, { n }) : ft.waiting.title;
    const sub = phase === "ready" && cheapest
      ? fmt(ft.ready.from, { price: eur(cheapest.totalEur, locale) })
      : fmt(total === 1 ? ft.waiting.countOne : ft.waiting.count, { n, total });
    return (
      <View style={styles.card}>
        <View style={styles.row}>
          <ObjectImage name="dolly" width={44} />
          <View style={styles.flex}>
            <Text style={type.headline}>{title}</Text>
            <Text style={[type.sub, phase === "ready" && styles.kraft]} accessibilityLiveRegion="polite">{sub}</Text>
          </View>
        </View>
        {phase === "waiting" ? <Progress n={n} total={total} /> : null}
        {n > 0 ? <Button label={ft.waiting.show} onPress={onOffers} style={styles.button} /> : null}
        {canWithdraw ? <Withdraw /> : null}
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <ObjectImage name="dolly" width={44} />
        <View style={styles.flex}>
          <Text style={type.headline}>{ft.cta.title}</Text>
          <Text style={type.sub}>{ft.cta.sub}</Text>
        </View>
      </View>
      <Button label={ft.cta.button} onPress={onRequest} style={styles.button} />
    </View>
  );
}

/** "Anfrage zurückziehen": the system alert names the action again; nothing happens on the first tap. */
export function Withdraw() {
  const { ft, withdraw } = useFestpreis();
  const w = ft.withdraw;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <>
      <Button
        variant="plain"
        label={w.button}
        busy={busy}
        style={styles.withdraw}
        onPress={() =>
          confirmAction({
            title: w.title, message: w.body, ok: w.confirm, cancel: w.keep, destructive: true,
            onOk: () => {
              setBusy(true);
              setError("");
              withdraw()
                .catch((e) => {
                  if (!(e instanceof Cancelled)) setError(w.error);
                })
                .finally(() => setBusy(false));
            },
          })
        }
      />
      {error ? <Text style={[type.sub, styles.center]} accessibilityRole="alert">{error}</Text> : null}
    </>
  );
}

/** One segment per expected price, filled as each one arrives (a count, not a timer). */
function Progress({ n, total }: { n: number; total: number }) {
  return (
    <View style={styles.segments} accessible={false}>
      {Array.from({ length: total }, (_, i) => (
        <View key={i} style={[styles.segment, i < n && styles.segmentOn]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 26, padding: 16, paddingLeft: 18 },
  row: { flexDirection: "row", alignItems: "center", gap: 14 },
  flex: { flex: 1, gap: 2 },
  gap: { marginTop: 4 },
  kraft: { color: colors.kraft, fontFamily: fonts.sans600 },
  button: { marginTop: 14 },
  segments: { flexDirection: "row", gap: 6, marginTop: 14 },
  segment: { flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.kraftTrack },
  segmentOn: { backgroundColor: colors.kraft },
  bookedRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  bookedWhen: { fontFamily: fonts.sans400, fontSize: 17, lineHeight: 22, color: colors.ink, marginTop: 6 },
  bookedPrice: { fontFamily: fonts.display700, fontSize: 30, lineHeight: 34, letterSpacing: -0.75, color: colors.ink, fontVariant: tabular, marginTop: 2 },
  struck: { color: colors.ink2, textDecorationLine: "line-through" },
  muted: { color: colors.ink2 },
  withdraw: { marginTop: 4 },
  center: { textAlign: "center" },
  note: { marginTop: 10, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.sep },
});

import { Pressable, StyleSheet, Text, View } from "react-native";
import { eur, formatDay, formatValidUntil, offerChips, plusEur, withAllEur } from "@/client/festpreis";
import type { Locale } from "@/domain/funFacts";
import { fmt } from "@/lib/i18n";
import type { FestpreisDict } from "@/lib/i18n/festpreis";
import type { MarketOffer } from "~/lib/api";
import { colors, fonts, tabular } from "~/theme";
import { SFIcon } from "~/ui/SFIcon";

/**
 * One firm's Festpreis: name and earliest day, the price (and the price with every add-on when some are open), the
 * three extras as chips (ticked when in the price, "+180" when they cost extra), liability and validity, and one
 * "Wählen". An expired offer keeps its row without the button.
 */
export function OfferCard({ offer, ft, locale, onChoose }: { offer: MarketOffer; ft: FestpreisDict; locale: Locale; onChoose?: () => void }) {
  const o = ft.offers;
  const price = eur(offer.totalEur, locale);
  const all = withAllEur(offer);
  const chips = offerChips(offer.quote, o.chips);
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <View style={styles.flex}>
          <Text style={styles.name} numberOfLines={2}>{offer.firm.name}</Text>
          {offer.earliestDate ? <Text style={styles.meta}>{fmt(o.earliest, { date: formatDay(offer.earliestDate, locale, ft) })}</Text> : null}
        </View>
        <View style={styles.priceCol}>
          <Text style={styles.price}>{price}</Text>
          {all !== null
            ? <Text style={[styles.meta, styles.kraft]}>{fmt(o.withAll, { price: eur(all, locale) })}</Text>
            : <Text style={styles.meta}>{o.allIncluded}</Text>}
        </View>
      </View>

      {chips.length ? (
        <View style={styles.chips}>
          {chips.map((c) =>
            c.state === "in" ? (
              <View key={c.key} style={[styles.chip, styles.chipIn]} accessible accessibilityLabel={`${c.label}, ${o.chips.included}`}>
                <SFIcon name="checkmark" size={13} weight="bold" />
                <Text style={styles.chipText}>{c.label}</Text>
              </View>
            ) : (
              <View key={c.key} style={[styles.chip, styles.chipExtra]} accessible accessibilityLabel={`${c.label}, ${o.chips.extra} ${eur(c.extraEur ?? 0, locale)}`}>
                <Text style={[styles.chipText, styles.ink2]}>
                  {c.label} <Text style={styles.plus}>{plusEur(c.extraEur ?? 0, locale)}</Text>
                </Text>
              </View>
            ),
          )}
        </View>
      ) : null}

      <View style={styles.liability}>
        <SFIcon name="shield" size={15} color={colors.ink3} />
        <Text style={[styles.meta, styles.flex]}>{o.liability}</Text>
      </View>
      <View style={styles.bottom}>
        <View style={styles.flex}>
          {offer.validUntil && !offer.booking ? (
            <Text style={styles.meta}>{offer.expired ? o.expired : fmt(o.validUntil, { date: formatValidUntil(offer.validUntil, locale, ft) })}</Text>
          ) : null}
        </View>
        {offer.booking ? (
          <Text style={[styles.meta, offer.booking.status !== "cancelled" && styles.kraft]}>
            {offer.booking.status === "confirmed" ? o.booked : offer.booking.status === "cancelled" ? o.cancelled : o.requested}
          </Text>
        ) : onChoose && !offer.expired ? (
          <Pressable accessibilityRole="button" accessibilityLabel={fmt(o.chooseA11y, { firm: offer.firm.name, price })} onPress={onChoose}
            hitSlop={6} style={({ pressed }) => [styles.go, pressed && styles.goPressed]}>
            <Text style={styles.goText}>{o.choose}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 26, paddingTop: 14, paddingBottom: 14, paddingHorizontal: 16 },
  top: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  flex: { flex: 1 },
  name: { fontFamily: fonts.sans600, fontSize: 17, lineHeight: 22, color: colors.ink },
  meta: { fontFamily: fonts.sans400, fontSize: 15, lineHeight: 20, color: colors.ink2, fontVariant: tabular },
  kraft: { color: colors.kraft, fontFamily: fonts.sans600 },
  ink2: { color: colors.ink2 },
  priceCol: { alignItems: "flex-end" },
  price: { fontFamily: fonts.display700, fontSize: 28, lineHeight: 31, letterSpacing: -0.7, color: colors.ink, fontVariant: tabular },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 12 },
  chip: { height: 32, borderRadius: 10, paddingHorizontal: 8, flexDirection: "row", alignItems: "center", gap: 4 },
  chipIn: { backgroundColor: colors.stepBg },
  chipExtra: { borderWidth: 1, borderColor: colors.sep },
  chipText: { fontFamily: fonts.sans500, fontSize: 14, color: colors.ink },
  plus: { fontFamily: fonts.sans600, color: colors.kraft },
  liability: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 12 },
  bottom: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 6, minHeight: 40 },
  go: { height: 40, paddingHorizontal: 20, borderRadius: 20, backgroundColor: colors.ink, alignItems: "center", justifyContent: "center" },
  goPressed: { backgroundColor: "#2E2B29" },
  goText: { fontFamily: fonts.sans600, fontSize: 16, color: colors.white },
});

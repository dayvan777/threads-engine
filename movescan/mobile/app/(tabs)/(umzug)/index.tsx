import { useRouter } from "expo-router";
import { useMemo } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { fmt, formatNumber } from "@/lib/i18n";
import { itemsText } from "~/lib/crew";
import { uncertainCount } from "~/lib/inventoryFilter";
import { planSteps, scanDay } from "~/lib/plan";
import { roomTotals } from "@/domain/rooms";
import { planDayText } from "@/client/festpreis";
import { FestpreisCard } from "~/components/festpreis/FestpreisCard";
import { HeroCard } from "~/components/umzug/HeroCard";
import { PlanCard } from "~/components/umzug/PlanCard";
import { PriceRow } from "~/components/umzug/PriceRow";
import { Welcome } from "~/components/umzug/Welcome";
import { useDraft } from "~/scan/DraftProvider";
import { useFestpreis } from "~/scan/FestpreisProvider";
import { usePlan } from "~/scan/PlanProvider";
import { useScan } from "~/scan/ScanProvider";
import { useNewScan } from "~/scan/useNewScan";
import { colors, space, type } from "~/theme";
import { TabHeader } from "~/ui/TabHeader";
import { tabBarSpace } from "~/ui/tabBarSpace";

/** Mein Umzug once there is a result; before that the welcome. */
export default function UmzugScreen() {
  const { state } = useScan();
  if (state.k !== "done") return <Welcome />;
  return <MeinUmzug />;
}

/**
 * The move at a glance: the hero card (m³, van, load bar, crew), the price range (opening "So rechnen wir") and
 * "Bis zum Umzug". Shows the inventory as edited, so changes in the Inventar tab show here at once.
 */
function MeinUmzug() {
  const router = useRouter();
  const newScan = useNewScan();
  const { t, locale, state } = useScan();
  const { items, totals } = useDraft();
  const { notes } = usePlan();
  const festpreis = useFestpreis();
  /** "Angefragt bei …" / "Gebucht bei …" while a booking owns the moving day; nothing once the firm cancelled */
  const dayBooked = planDayText(festpreis.booked, festpreis.ft.booked) ?? undefined;
  const now = useMemo(() => new Date(), []);
  const m = t.app.mein;
  const guide = state.k === "done" ? state.result.priceGuide : undefined;
  const rooms = roomTotals(items).length;
  const uncertain = uncertainCount(items);
  const steps = planSteps({ notes, rooms, uncertain, now });
  const when = notes.scannedAt ? scanDay(notes.scannedAt, now, locale) : null;
  const subtitle = [
    when ? fmt(m.scanned[when.day], { time: when.time, date: when.date }) : null,
    itemsText(t, totals.itemCount),
    `${formatNumber(totals.weightKg, locale, 0)} kg`,
  ].filter(Boolean).join(" · ");

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.content}
      refreshControl={
        festpreis.record && festpreis.phase !== "booked"
          ? <RefreshControl refreshing={festpreis.refreshing} onRefresh={() => void festpreis.refresh()} tintColor={colors.ink2} />
          : undefined
      }
    >
      <TabHeader
        title={m.title}
        subtitle={subtitle}
        grouped
        actions={[
          { icon: "square.and.arrow.up", label: m.share, onPress: () => router.push("/share") },
          {
            icon: "ellipsis",
            label: m.more,
            cancel: t.app.newScan.keep,
            menu: [
              { label: m.menuHow, icon: "doc.text", onPress: () => router.push("/how") },
              { label: m.menuNew, icon: "viewfinder", onPress: newScan },
            ],
          },
        ]}
      />
      <View style={styles.cards}>
        <HeroCard items={items} totals={totals} t={t} locale={locale} />
        {guide ? <PriceRow guide={guide} t={t} locale={locale} onPress={() => router.push("/how")} /> : null}
        <FestpreisCard locale={locale} onRequest={() => router.push("/festpreis/anfragen")} onOffers={() => router.push("/festpreis/angebote")} />
      </View>
      <Text style={[type.section, styles.section]} accessibilityRole="header">{m.planTitle}</Text>
      <View style={styles.plan}>
        <PlanCard
          steps={steps}
          t={t}
          locale={locale}
          now={now}
          on={{
            check: () => router.navigate({ pathname: "/inventar", params: uncertain > 0 ? { filter: "check", n: String(Date.now()) } : {} }),
            helpers: () => router.navigate("/helfer"),
            // Once booked, the day belongs to the booking: the row opens the offers, not the day sheet.
            day: () => router.push(dayBooked ? "/festpreis/angebote" : "/day"),
          }}
          dayBooked={dayBooked}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: tabBarSpace },
  cards: { marginTop: 22, paddingHorizontal: space.lg, gap: 14 },
  section: { marginTop: 22, paddingHorizontal: space.xl },
  plan: { marginTop: 10, paddingHorizontal: space.lg },
});

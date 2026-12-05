import ArrowRight from "lucide-react-native/icons/arrow-right";
import Pencil from "lucide-react-native/icons/pencil";
import Share2 from "lucide-react-native/icons/share-2";
import Sparkles from "lucide-react-native/icons/sparkles";
import { Redirect, useRouter } from "expo-router";
import { useMemo } from "react";
import { ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { funFacts } from "@/domain/funFacts";
import { loadPercent } from "@/domain/totals";
import { fmt, formatNumber } from "@/lib/i18n";
import { Button } from "~/components/Button";
import { CountUp } from "~/components/CountUp";
import { Footer } from "~/components/Footer";
import { GrowBar } from "~/components/GrowBar";
import { InventoryList } from "~/components/result/InventoryList";
import { ResultPhoto } from "~/components/result/ResultPhoto";
import { RoomBar } from "~/components/result/RoomBar";
import { TopBar } from "~/components/TopBar";
import { sharePayload } from "~/lib/share";
import { goHome } from "~/scan/navigation";
import { useScan } from "~/scan/ScanProvider";
import { colors, fonts, radius, space, type } from "~/theme";

/** The result: volume, vehicle, rooms, crew, price guide (DE), fun facts and the inventory by room. */
export default function ResultScreen() {
  const { state } = useScan();
  if (state.k === "consent") return <Redirect href="/" />;
  if (state.k !== "done") return <Redirect href="/scan/progress" />;
  return <Result scan={state.scan} result={state.result} />;
}

type Done = Extract<ReturnType<typeof useScan>["state"], { k: "done" }>;

function Result({ scan, result }: { scan: Done["scan"]; result: Done["result"] }) {
  const router = useRouter();
  const { t, locale, share, reset, previews, frameCount } = useScan();
  // The provider keeps the middle frame for the result; none after a relaunch, then there is no photo.
  const photo = previews[Math.floor(previews.length / 2)];
  const { items, totals, priceGuide } = result;
  const facts = useMemo(() => funFacts(items, totals, locale), [items, totals, locale]);
  const load = loadPercent(totals);
  const vol = formatNumber(totals.volumeM3, locale);

  async function onShare() {
    share();
    // Built before the sheet opens: a missing API URL drops the link, not the whole share.
    const payload = sharePayload(fmt(t.result.shareText, { volume: vol, items: totals.itemCount }), scan.shareSlug);
    try {
      await Share.share(payload);
    } catch {
      // The share sheet failed to open; nothing to undo.
    }
  }

  return (
    <View style={styles.screen}>
      {photo ? null : <TopBar brand={t.brand} />}
      <ScrollView>
        {photo ? <ResultPhoto uri={photo} frameCount={frameCount} t={t} /> : null}
        {/* With a photo, the result is a sheet over its lower edge (same composition as the web). */}
        <View style={[styles.content, photo ? styles.sheet : null]}>
        <View style={styles.headRow}>
          <Text style={styles.label} accessibilityRole="header">{t.result.title}</Text>
          <View style={styles.aiChip}>
            <Sparkles size={12} color={colors.sand} strokeWidth={2} />
            <Text style={styles.aiText}>{t.result.aiLabel}</Text>
          </View>
        </View>

        <View style={styles.volumeRow} accessible accessibilityLabel={`${vol} m³`}>
          <CountUp value={totals.volumeM3} locale={locale} style={styles.volume} />
          <Text style={styles.unit}> m³</Text>
        </View>
        <Text style={styles.summary}>
          {totals.itemCount} {t.result.items} · {formatNumber(totals.weightKg, locale, 0)} kg · {totals.boxes} {t.result.boxes}
        </Text>

        <View style={styles.block}>
          <View style={styles.vehicleRow}>
            <Text style={styles.vehicle}>
              {totals.vehicleCount > 1 ? `${totals.vehicleCount}× ` : ""}{t.result.vehicles[totals.vehicle]}
            </Text>
            <Text style={styles.muted}>{load} %</Text>
          </View>
          <GrowBar style={styles.bar}>
            <View style={{ flex: load, backgroundColor: colors.sand, borderRadius: radius.pill }} />
            <View style={{ flex: 100 - load }} />
          </GrowBar>
          <Text style={styles.caption}>{t.result.vehicle} · {fmt(t.landing.mock.load, { p: load })}</Text>
        </View>

        <View style={styles.block}>
          <RoomBar items={items} locale={locale} />
        </View>

        <View style={[styles.tiles, styles.block]}>
          <View style={styles.tile}>
            <Text style={styles.label}>{t.landing.bento.helpersLabel}</Text>
            <Text style={styles.tileValue}>{totals.helpers}</Text>
          </View>
          <View style={styles.tile}>
            <Text style={styles.label}>{t.landing.bento.hoursLabel}</Text>
            <Text style={styles.tileValue}>{formatNumber(totals.crewHours, locale)} h</Text>
          </View>
        </View>

        {priceGuide ? (
          <View style={styles.price}>
            <Text style={styles.label}>{t.result.priceTitle}</Text>
            <Text style={styles.priceValue}>
              {formatNumber(priceGuide.lowEur, locale, 0)}–{formatNumber(priceGuide.highEur, locale, 0)}
              <Text style={styles.priceUnit}> €</Text>
            </Text>
            <Text style={styles.note}>{t.result.priceNote}</Text>
          </View>
        ) : null}

        {facts.length > 0 ? (
          <View style={styles.section}>
            <Text style={type.heading} accessibilityRole="header">{t.result.funTitle}</Text>
            <View style={styles.facts}>
              {facts.map((f) => (
                <View key={f} style={styles.fact}>
                  <View style={styles.factDot} />
                  <Text style={styles.factText}>{f}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        <View style={styles.section}>
          <View style={styles.listHead}>
            <Text style={type.heading} accessibilityRole="header">{t.result.listTitle}</Text>
            <Button
              variant="text"
              label={t.result.edit}
              labelStyle={styles.editLabel}
              icon={<Pencil size={16} color={colors.text} strokeWidth={1.75} />}
              onPress={() => router.push("/scan/edit")}
            />
          </View>
          <View style={styles.listBody}>
            <InventoryList items={items} locale={locale} />
          </View>
        </View>

        <Button
          variant="text"
          label={t.scan.newScan}
          style={styles.newScan}
          labelStyle={styles.newScanLabel}
          onPress={() => {
            void reset();
            goHome(router);
          }}
        />
        </View>
      </ScrollView>

      <Footer>
        <View style={styles.actions}>
          <Button
            variant="outline"
            label=""
            accessibilityLabel={t.result.share}
            icon={<Share2 size={20} color={colors.text} strokeWidth={1.75} />}
            style={styles.shareBtn}
            onPress={() => void onShare()}
          />
          <Button
            label={priceGuide ? t.app.result.cta : t.result.ctaOther}
            labelStyle={styles.ctaLabel}
            iconAfter={<ArrowRight size={20} color={colors.black} strokeWidth={2} />}
            style={styles.cta}
            onPress={() => router.push({ pathname: "/waitlist", params: { scan: scan.scanId } })}
          />
        </View>
      </Footer>
    </View>
  );
}

const tabular = { fontVariant: ["tabular-nums" as const] };
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.coal950 },
  content: { paddingHorizontal: space.xl, paddingTop: space.xl, paddingBottom: space.xxl, backgroundColor: colors.coal950 },
  sheet: { marginTop: -space.xxl, paddingTop: 28, borderTopLeftRadius: 32, borderTopRightRadius: 32 },
  headRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: space.md },
  label: { fontFamily: fonts.sans500, fontSize: 13, lineHeight: 17, color: "rgba(255,255,255,0.5)" },
  aiChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: "rgba(232,189,140,0.25)",
  },
  aiText: { fontFamily: fonts.sans500, fontSize: 12, lineHeight: 16, color: colors.sand },
  volumeRow: { marginTop: space.md, flexDirection: "row", alignItems: "baseline" },
  volume: { fontFamily: fonts.display600, fontSize: 72, lineHeight: 76, letterSpacing: -2.9, color: colors.text, ...tabular },
  unit: { fontFamily: fonts.display500, fontSize: 30, lineHeight: 34, color: "rgba(255,255,255,0.45)" },
  summary: { ...type.body, marginTop: space.md, color: colors.muted, ...tabular },
  block: { marginTop: 28 },
  vehicleRow: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: space.lg },
  vehicle: { fontFamily: fonts.sans400, fontSize: 20, lineHeight: 26, color: colors.text },
  muted: { ...type.body, color: colors.muted, ...tabular },
  bar: { marginTop: space.md },
  caption: { marginTop: space.sm, fontFamily: fonts.sans400, fontSize: 14, lineHeight: 19, color: "rgba(255,255,255,0.4)" },
  tiles: { flexDirection: "row", gap: space.md },
  tile: { flex: 1, padding: space.lg, borderRadius: 20, backgroundColor: colors.coal800 },
  tileValue: { marginTop: 6, fontFamily: fonts.display600, fontSize: 30, lineHeight: 34, letterSpacing: -0.9, color: colors.text, ...tabular },
  price: { marginTop: space.md, padding: space.xl, borderRadius: 28, backgroundColor: colors.coal800 },
  priceValue: {
    marginTop: space.sm,
    fontFamily: fonts.display600,
    fontSize: 46,
    lineHeight: 50,
    letterSpacing: -1.4,
    color: colors.sand,
    ...tabular,
  },
  priceUnit: { fontSize: 24, color: "rgba(255,255,255,0.45)" },
  note: { marginTop: space.sm, fontFamily: fonts.sans400, fontSize: 14, lineHeight: 20, color: "rgba(255,255,255,0.45)" },
  section: { marginTop: space.x3 },
  facts: { marginTop: space.lg, gap: space.sm },
  fact: { flexDirection: "row", gap: space.md, paddingHorizontal: space.lg, paddingVertical: 14, borderRadius: 20, backgroundColor: colors.coal800 },
  factDot: { marginTop: 8, width: 6, height: 6, borderRadius: 3, backgroundColor: colors.sand },
  factText: { flex: 1, fontFamily: fonts.sans400, fontSize: 16, lineHeight: 22, color: "rgba(255,255,255,0.8)" },
  listHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  editLabel: { fontSize: 15, color: colors.text },
  listBody: { marginTop: space.md },
  newScan: { marginTop: space.x4, alignSelf: "center" },
  newScanLabel: { color: "rgba(255,255,255,0.45)" },
  actions: { flexDirection: "row", gap: space.sm },
  shareBtn: { width: 52, paddingHorizontal: 0 },
  cta: { flex: 1, paddingHorizontal: space.lg },
  ctaLabel: { fontSize: 15, lineHeight: 19, flexShrink: 1, textAlign: "center" },
});

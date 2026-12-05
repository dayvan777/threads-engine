import ChevronRight from "lucide-react-native/icons/chevron-right";
import ShareIcon from "lucide-react-native/icons/share";
import { useMemo, useState, type ReactNode } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Locale } from "@/domain/funFacts";
import type { Item, PriceGuide, Totals } from "@/domain/inventory";
import { fmt, formatNumber, type Dict } from "@/lib/i18n";
import { Button } from "~/components/Button";
import { CategoryIcon } from "~/components/CategoryIcon";
import { CountUp } from "~/components/CountUp";
import { Footer } from "~/components/Footer";
import { Icon } from "~/components/Icon";
import { RoundButton } from "~/components/RoundButton";
import { HowSheet } from "~/components/result/HowSheet";
import { RoomCards } from "~/components/result/RoomCards";
import { RoomSheet } from "~/components/result/RoomSheet";
import { FitPill } from "~/components/result/FitPill";
import { VanHero } from "~/components/VanHero";
import { boxesText, crewText, itemsText } from "~/lib/crew";
import { laderaum } from "~/lib/laderaum";
import type { Frame } from "~/lib/progress";
import { biggestItems, flagsSummary } from "~/lib/resultFacts";
import { colors, fonts, radius, space, type } from "~/theme";

const COUNT_MS = 600;

export type ResultActions =
  | { mode: "scan"; onClose: () => void; onEdit: () => void; onShare: () => void; onCta: () => void }
  | { mode: "example"; onClose: () => void; onCta: () => void };

/**
 * The result as one yellow block and the facts under it: the m³ with pieces, weight and boxes, the vehicle with
 * every room's cartons in it and the free space, and the black "fits" pill. Below: one card per room (same colours
 * as the cartons; a tap lists the room), the price with "So rechnen wir", what to check, the largest pieces and
 * the user's own frames. The example ("Beispiel ansehen") is the same screen on sample data: no edit, no share.
 */
export function ResultView({ items, totals, priceGuide, frames, frameCount, t, locale, actions, sheet }: {
  items: Item[];
  totals: Totals;
  priceGuide: PriceGuide | undefined;
  frames: Frame[];
  frameCount: number;
  t: Dict;
  locale: Locale;
  actions: ResultActions;
  /** An extra sheet the screen owns (share, leave), drawn above everything. */
  sheet?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const r = t.app.result;
  const [room, setRoom] = useState<string | null>(null);
  const [how, setHow] = useState(false);
  const load = useMemo(() => laderaum(items, totals), [items, totals]);
  const biggest = useMemo(() => biggestItems(items), [items]);
  const flags = useMemo(() => flagsSummary(items), [items]);
  const colorOf = useMemo(() => new Map(load.segments.map((s) => [s.room, s.color])), [load]);
  const n = (v: number, d = 1) => formatNumber(v, locale, d);

  const volume = n(totals.volumeM3);
  const big = volume.length <= 4 ? 96 : volume.length === 5 ? 80 : 66;
  const stats = [itemsText(t, totals.itemCount), fmt(r.kg, { kg: n(totals.weightKg, 0) }), boxesText(t, totals.boxes)];
  const watch = [
    ...(flags.fragile > 0 ? [fmt(r.fragile, { n: flags.fragile })] : []),
    ...(flags.disassembly > 0 ? [fmt(r.disassembly, { n: flags.disassembly })] : []),
  ].join(" · ");
  const price = priceGuide ? `${n(priceGuide.lowEur, 0)}–${n(priceGuide.highEur, 0)} €` : null;

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={[styles.block, { paddingTop: insets.top + space.xs }]}>
          <View style={styles.top}>
            <RoundButton label={r.close} onPress={actions.onClose}>
              <Icon name="x" size={20} strokeWidth={2.6} />
            </RoundButton>
            {actions.mode === "scan" ? (
              <RoundButton label={t.result.share} text={r.share} onPress={actions.onShare}>
                <ShareIcon size={18} color={colors.ink} strokeWidth={2.4} />
              </RoundButton>
            ) : (
              <View style={styles.exampleTag}>
                <Text style={styles.exampleText}>{r.example}</Text>
              </View>
            )}
          </View>

          <View style={styles.numRow}>
            <View style={styles.volume} accessible accessibilityLabel={`${volume} m³`}>
              <CountUp value={totals.volumeM3} locale={locale} duration={COUNT_MS}
                style={[type.number, styles.big, { fontSize: big, lineHeight: big * 0.92, letterSpacing: -big / 24 }]} />
              <Text style={[styles.unit, { fontSize: big * 0.4 }]}>m³</Text>
            </View>
            <Text style={styles.stats}>{stats.join("\n")}</Text>
          </View>

          <View style={styles.hero}>
            <VanHero model={load} t={t} locale={locale} width={width} pad={28} delay={150} />
          </View>
        </View>
        <FitPill model={load} totals={totals} t={t} style={styles.fit} />

        <RoomCards segments={load.segments} t={t} locale={locale} onRoom={setRoom} style={styles.rooms} />

        {price ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${price}, ${crewText(t, totals, locale)}, ${r.priceNote}`}
            accessibilityHint={r.how.open}
            onPress={() => setHow(true)}
            style={({ pressed }) => [styles.card, styles.priceCard, pressed && styles.pressed]}
          >
            <Text style={styles.price}>{price}</Text>
            <Text style={styles.priceLine}>{crewText(t, totals, locale)}</Text>
            <Text style={styles.priceNote}>{r.priceNote}</Text>
            <View style={styles.how}>
              <Text style={styles.howText}>{r.how.open}</Text>
              <ChevronRight size={20} color={colors.ink} strokeWidth={2.6} />
            </View>
          </Pressable>
        ) : (
          <View style={[styles.card, styles.priceCard]} accessible>
            <Text style={styles.price}>{crewText(t, totals, locale)}</Text>
          </View>
        )}
        {actions.mode === "scan" || watch ? (
          <View style={[styles.card, styles.facts]}>
            {actions.mode === "scan" ? (
              <Pressable accessibilityRole="button" onPress={actions.onEdit} style={({ pressed }) => [styles.factRow, pressed && styles.pressed]}>
                <View style={styles.flex}>
                  <Text style={styles.factText}>{frameCount > 0 ? fmt(r.estimated, { n: frameCount }) : r.estimatedUnknown}</Text>
                  <Text style={styles.factStrong}>{r.check}</Text>
                </View>
                <ChevronRight size={20} color={colors.ink} strokeWidth={2.4} />
              </Pressable>
            ) : null}
            {watch ? (
              <View style={[styles.factRow, actions.mode === "scan" && styles.divider]} accessible>
                <Text style={styles.factText}>{r.watchTitle}</Text>
                <Text style={styles.factValue}>{watch}</Text>
              </View>
            ) : null}
          </View>
        ) : null}

        {biggest.length > 0 ? (
          <Section title={r.biggestTitle}>
            {biggest.map((it) => (
              <View key={it.id} style={styles.itemRow} accessible>
                <View style={[styles.itemIcon, { backgroundColor: colorOf.get(it.room) ?? colors.mist }]}>
                  <CategoryIcon category={it.category} size={22} />
                </View>
                <View style={styles.flex}>
                  <Text style={styles.itemName}>{it.name}</Text>
                  <Text style={styles.itemValue}>{fmt(r.itemLine, { v: n(it.volumeM3), kg: n(it.weightKg, 0) })}</Text>
                </View>
              </View>
            ))}
          </Section>
        ) : null}

        {frames.length > 0 ? (
          <Section title={r.framesTitle}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.frames} style={styles.framesWrap}>
              {frames.map((f) => (
                <Image key={f.n} source={{ uri: f.uri }} resizeMode="cover" style={styles.frame}
                  accessibilityLabel={fmt(r.frameOf, { n: f.n, total: Math.max(frameCount, f.n) })} />
              ))}
            </ScrollView>
          </Section>
        ) : null}
      </ScrollView>

      <Footer>
        <Button label={actions.mode === "scan" ? (priceGuide ? r.cta : t.result.ctaOther) : r.exampleCta} onPress={actions.onCta} />
      </Footer>

      {room ? <RoomSheet room={room} color={colorOf.get(room)} items={items} t={t} locale={locale} onClose={() => setRoom(null)} /> : null}
      {how ? <HowSheet totals={totals} t={t} locale={locale} onClose={() => setHow(false)} /> : null}
      {sheet}
    </View>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={type.section} accessibilityRole="header">{title}</Text>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

const tabular = { fontVariant: ["tabular-nums" as const] };
const FIT_H = 52;
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  scroll: { paddingBottom: space.x3 },
  block: { backgroundColor: colors.yellow, borderBottomLeftRadius: radius.block, borderBottomRightRadius: radius.block, paddingBottom: FIT_H / 2 + space.sm },
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: space.xl, paddingTop: space.xs },
  exampleTag: { height: 36, borderRadius: 18, paddingHorizontal: 14, justifyContent: "center", backgroundColor: colors.onColor },
  exampleText: { fontFamily: fonts.sans600, fontSize: 15, lineHeight: 20, color: colors.ink },
  numRow: { flexDirection: "row", alignItems: "flex-end", paddingHorizontal: space.xl, paddingTop: space.md, gap: space.md },
  volume: { flexDirection: "row", alignItems: "flex-end" },
  big: { includeFontPadding: false },
  unit: { fontFamily: fonts.display800, color: colors.ink, marginLeft: 4, marginBottom: 4 },
  stats: { flex: 1, textAlign: "right", fontFamily: fonts.sans600, fontSize: 16, lineHeight: 21, color: colors.ink, ...tabular },
  hero: { marginTop: -space.md },
  fit: { marginTop: -FIT_H / 2, marginHorizontal: space.xl, height: FIT_H },
  rooms: { marginTop: space.lg, marginHorizontal: space.xl },
  card: { marginHorizontal: space.xl, borderRadius: radius.xl, backgroundColor: colors.mist },
  priceCard: { marginTop: space.md - 2, padding: space.lg, paddingLeft: space.lg + 2 },
  flex: { flex: 1 },
  price: { fontFamily: fonts.display800, fontSize: 30, lineHeight: 33, letterSpacing: -0.6, color: colors.ink, ...tabular },
  priceLine: { marginTop: space.xs, fontFamily: fonts.sans600, fontSize: 15, lineHeight: 20, color: colors.inkSoft, ...tabular },
  priceNote: { marginTop: 1, fontFamily: fonts.sans500, fontSize: 14, lineHeight: 19, color: colors.inkMuted },
  how: { marginTop: space.md, minHeight: 46, borderRadius: 23, backgroundColor: colors.white, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingLeft: space.lg, paddingRight: space.md },
  howText: { fontFamily: fonts.sans700, fontSize: 16, lineHeight: 21, color: colors.ink },
  facts: { marginTop: space.md - 2, paddingHorizontal: space.lg + 2 },
  factRow: { flexDirection: "row", alignItems: "center", gap: space.md, minHeight: 56, paddingVertical: space.md },
  factText: { fontFamily: fonts.sans500, fontSize: 15, lineHeight: 20, color: colors.inkSoft },
  factStrong: { marginTop: 2, fontFamily: fonts.sans600, fontSize: 16, lineHeight: 21, color: colors.ink },
  factValue: { flex: 1, textAlign: "right", fontFamily: fonts.sans600, fontSize: 15, lineHeight: 20, color: colors.ink, ...tabular },
  divider: { borderTopWidth: 1, borderColor: colors.line },
  pressed: { opacity: 0.7 },
  section: { marginTop: space.x3, paddingHorizontal: space.xl },
  sectionBody: { marginTop: space.md, gap: space.sm },
  itemRow: { flexDirection: "row", alignItems: "center", gap: space.md, minHeight: 56 },
  itemIcon: { width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  itemName: { fontFamily: fonts.sans600, fontSize: 17, lineHeight: 22, color: colors.ink },
  itemValue: { marginTop: 1, fontFamily: fonts.sans500, fontSize: 15, lineHeight: 20, color: colors.inkSoft, ...tabular },
  framesWrap: { marginHorizontal: -space.xl },
  frames: { gap: space.sm, paddingHorizontal: space.xl },
  frame: { width: 144, height: 108, borderRadius: radius.lg, backgroundColor: colors.mist },
});

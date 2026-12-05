import ArrowRight from "lucide-react-native/icons/arrow-right";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import ShareIcon from "lucide-react-native/icons/share";
import { useMemo, useState, type ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Locale } from "@/domain/funFacts";
import type { Item, PriceGuide, Totals } from "@/domain/inventory";
import { fmt, formatNumber, type Dict } from "@/lib/i18n";
import { Button } from "~/components/Button";
import { CategoryIcon } from "~/components/CategoryIcon";
import { CountUp } from "~/components/CountUp";
import { FloatButton } from "~/components/FloatButton";
import { Footer } from "~/components/Footer";
import { Icon } from "~/components/Icon";
import { FramePager } from "~/components/result/FramePager";
import { HelperGlyphs } from "~/components/result/HelperGlyphs";
import { HowSheet } from "~/components/result/HowSheet";
import { LaderaumBar } from "~/components/result/LaderaumBar";
import { RoomSheet } from "~/components/result/RoomSheet";
import { VanLadder } from "~/components/result/VanLadder";
import { laderaum } from "~/lib/laderaum";
import { vehicleLadder } from "~/lib/ladder";
import type { Frame } from "~/lib/progress";
import { biggestItems, flagsSummary, rankedRooms } from "~/lib/resultFacts";
import { colors, fonts, hit, radius, space } from "~/theme";

const COUNT_MS = 600;

export type ResultActions =
  | { mode: "scan"; onClose: () => void; onEdit: () => void; onShare: () => void; onCta: () => void }
  | { mode: "example"; onClose: () => void; onCta: () => void };

/**
 * The result as one story: the user's frames, the m³ and the Laderaum bar (does it fit), the van ladder, the
 * effort and price with its calculation, where the numbers come from, then rooms and largest pieces.
 * The example ("Beispiel ansehen") is the same screen on sample data: no edit, no share, no waitlist.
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
  const r = t.app.result;
  const [room, setRoom] = useState<string | null>(null);
  const [how, setHow] = useState(false);
  const bar = useMemo(() => laderaum(items, totals), [items, totals]);
  const ladder = useMemo(() => vehicleLadder(totals), [totals]);
  const rooms = useMemo(() => rankedRooms(items), [items]);
  const biggest = useMemo(() => biggestItems(items), [items]);
  const flags = useMemo(() => flagsSummary(items), [items]);
  const example = actions.mode === "example";
  const n = (v: number, d = 1) => formatNumber(v, locale, d);

  const close = <Icon name="x" size={22} />;
  const effort = totals.crewHours === 1
    ? fmt(r.effortOneHour, { helpers: totals.helpers })
    : fmt(r.effort, { helpers: totals.helpers, hours: n(totals.crewHours) });
  const watch = [
    ...(flags.fragile > 0 ? [fmt(r.fragile, { n: flags.fragile })] : []),
    ...(flags.disassembly > 0 ? [fmt(r.disassembly, { n: flags.disassembly })] : []),
  ].join(" · ");

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {frames.length > 0 ? (
          <View style={{ paddingTop: insets.top + space.xs }}>
            <FramePager frames={frames} total={frameCount} t={t} />
            <View style={[styles.float, { top: insets.top + space.xs + space.md }]}>
              <FloatButton label={r.close} onPress={actions.onClose}>{close}</FloatButton>
            </View>
          </View>
        ) : (
          <View style={[styles.bare, { paddingTop: insets.top + space.xs }]}>
            <Pressable accessibilityRole="button" accessibilityLabel={r.close} onPress={actions.onClose} hitSlop={4}
              style={({ pressed }) => [styles.closeBare, pressed && styles.pressed]}>
              {close}
            </Pressable>
          </View>
        )}

        <View style={styles.content}>
          {example ? <Text style={styles.example}>{r.example}</Text> : null}
          <View style={styles.volumeRow} accessible accessibilityLabel={`${n(totals.volumeM3)} m³`}>
            <CountUp value={totals.volumeM3} locale={locale} duration={COUNT_MS} style={styles.volume} />
            <Text style={styles.unit}> m³</Text>
          </View>
          <Text style={styles.summary}>
            {fmt(r.summary, { items: totals.itemCount, kg: n(totals.weightKg, 0), boxes: totals.boxes })}
          </Text>

          <View style={styles.bar}>
            <LaderaumBar model={bar} t={t} locale={locale} delay={COUNT_MS} onRoom={setRoom} />
          </View>

          <Section title={r.ladderTitle}>
            <VanLadder model={ladder} volumeM3={totals.volumeM3} t={t} locale={locale} delay={COUNT_MS + 900} />
          </Section>

          <Section title={r.effortTitle}>
            <View style={styles.effort} accessible accessibilityLabel={effort}>
              <HelperGlyphs n={totals.helpers} />
              <Text style={styles.effortText}>{effort}</Text>
            </View>
            {priceGuide ? (
              <>
                <Text style={styles.price}>
                  {n(priceGuide.lowEur, 0)}–{n(priceGuide.highEur, 0)} €
                </Text>
                <Text style={styles.priceNote}>{r.priceNote}</Text>
                <Pressable accessibilityRole="button" onPress={() => setHow(true)} hitSlop={6}
                  style={({ pressed }) => [styles.link, pressed && styles.pressed]}>
                  <Text style={styles.linkText}>{r.how.open}</Text>
                  <ChevronRight size={18} color={colors.sand} strokeWidth={2} />
                </Pressable>
              </>
            ) : null}
          </Section>

          <View style={styles.rows}>
            {actions.mode === "scan" ? (
              <Pressable accessibilityRole="button" onPress={actions.onEdit}
                style={({ pressed }) => [styles.factRow, pressed && styles.pressed]}>
                <View style={styles.flex}>
                  <Text style={styles.factText}>{frameCount > 0 ? fmt(r.estimated, { n: frameCount }) : r.estimatedUnknown}</Text>
                  <Text style={styles.factLink}>{r.check}</Text>
                </View>
                <ChevronRight size={18} color={colors.muted} strokeWidth={2} />
              </Pressable>
            ) : null}
            {watch ? (
              <View style={[styles.factRow, actions.mode === "scan" && styles.divider]} accessible>
                <Text style={styles.factLabel}>{r.watchTitle}</Text>
                <Text style={styles.factValue}>{watch}</Text>
              </View>
            ) : null}
          </View>

          <Section title={r.roomsTitle}>
            {rooms.map((x, i) => (
              <Pressable
                key={x.room}
                accessibilityRole="button"
                accessibilityLabel={`${x.room}, ${fmt(r.roomLine, { v: n(x.vol), n: x.count })}`}
                accessibilityHint={r.roomHint}
                onPress={() => setRoom(x.room)}
                style={({ pressed }) => [styles.roomRow, i > 0 && styles.divider, pressed && styles.pressed]}
              >
                <View style={styles.roomLine}>
                  <Text style={styles.roomName} numberOfLines={1}>{x.room}</Text>
                  <Text style={styles.roomValue}>{fmt(r.roomLine, { v: n(x.vol), n: x.count })}</Text>
                  <ChevronRight size={18} color={colors.muted} strokeWidth={2} />
                </View>
                <View style={styles.roomTrack}>
                  <View style={[styles.roomFill, { width: `${Math.max(2, x.share * 100)}%` }]} />
                </View>
              </Pressable>
            ))}
          </Section>

          {biggest.length > 0 ? (
            <Section title={r.biggestTitle}>
              {biggest.map((it, i) => (
                <View key={it.id} style={[styles.itemRow, i > 0 && styles.divider]} accessible>
                  <CategoryIcon category={it.category} size={20} color={colors.sand} />
                  <Text style={styles.itemName}>{it.name}</Text>
                  <Text style={styles.itemValue}>{fmt(r.itemLine, { v: n(it.volumeM3), kg: n(it.weightKg, 0) })}</Text>
                </View>
              ))}
            </Section>
          ) : null}
        </View>
      </ScrollView>

      <Footer>
        {actions.mode === "scan" ? (
          <View style={styles.actions}>
            <Button
              variant="outline"
              label=""
              accessibilityLabel={t.result.share}
              icon={<ShareIcon size={20} color={colors.text} strokeWidth={1.75} />}
              style={styles.shareBtn}
              onPress={actions.onShare}
            />
            <Button
              label={priceGuide ? r.cta : t.result.ctaOther}
              labelStyle={styles.ctaLabel}
              iconAfter={<ArrowRight size={20} color={colors.black} strokeWidth={2} />}
              style={styles.cta}
              onPress={actions.onCta}
            />
          </View>
        ) : (
          <Button label={r.exampleCta} onPress={actions.onCta} />
        )}
      </Footer>

      {room ? <RoomSheet room={room} items={items} t={t} locale={locale} onClose={() => setRoom(null)} /> : null}
      {how ? <HowSheet totals={totals} t={t} locale={locale} onClose={() => setHow(false)} /> : null}
      {sheet}
    </View>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle} accessibilityRole="header">{title}</Text>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

const tabular = { fontVariant: ["tabular-nums" as const] };
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.coal950 },
  scroll: { paddingBottom: space.x4 },
  float: { position: "absolute", left: 24 },
  bare: { paddingHorizontal: space.md },
  closeBare: { width: hit, height: hit, borderRadius: hit / 2, alignItems: "center", justifyContent: "center", backgroundColor: colors.coal800 },
  pressed: { opacity: 0.6 },
  content: { paddingHorizontal: space.xl, paddingTop: space.xl },
  example: { fontFamily: fonts.sans500, fontSize: 15, lineHeight: 20, color: colors.sand, marginBottom: space.xs },
  volumeRow: { flexDirection: "row", alignItems: "baseline" },
  volume: { fontFamily: fonts.display600, fontSize: 68, lineHeight: 72, letterSpacing: -2.6, color: colors.cream, ...tabular },
  unit: { fontFamily: fonts.display500, fontSize: 30, lineHeight: 34, color: "rgba(255,255,255,0.5)" },
  summary: { marginTop: space.xs, fontFamily: fonts.sans400, fontSize: 16, lineHeight: 22, color: colors.soft, ...tabular },
  bar: { marginTop: space.x3 },
  section: { marginTop: space.x3, paddingTop: space.xxl, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  sectionTitle: { fontFamily: fonts.display600, fontSize: 22, lineHeight: 26, letterSpacing: -0.5, color: colors.cream },
  sectionBody: { marginTop: space.lg },
  effort: { flexDirection: "row", alignItems: "center", gap: space.md },
  effortText: { flex: 1, fontFamily: fonts.sans400, fontSize: 17, lineHeight: 23, color: colors.cream, ...tabular },
  price: { marginTop: space.xl, fontFamily: fonts.display500, fontSize: 28, lineHeight: 32, letterSpacing: -0.6, color: colors.cream, ...tabular },
  priceNote: { marginTop: 2, fontFamily: fonts.sans400, fontSize: 14, lineHeight: 19, color: colors.muted },
  link: { marginTop: space.md, flexDirection: "row", alignItems: "center", gap: 2, minHeight: hit, alignSelf: "flex-start" },
  linkText: { fontFamily: fonts.sans500, fontSize: 16, lineHeight: 21, color: colors.sand },
  rows: { marginTop: space.xl, borderRadius: radius.lg, backgroundColor: colors.coal900, paddingHorizontal: space.lg },
  factRow: { flexDirection: "row", alignItems: "center", gap: space.md, minHeight: 52, paddingVertical: space.md },
  flex: { flex: 1 },
  factText: { fontFamily: fonts.sans400, fontSize: 16, lineHeight: 21, color: colors.cream },
  factLink: { marginTop: 2, fontFamily: fonts.sans400, fontSize: 15, lineHeight: 20, color: colors.sand },
  factLabel: { fontFamily: fonts.sans400, fontSize: 16, lineHeight: 21, color: colors.cream },
  factValue: { flex: 1, textAlign: "right", fontFamily: fonts.sans400, fontSize: 15, lineHeight: 21, color: colors.soft, ...tabular },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  roomRow: { paddingVertical: space.md },
  roomLine: { flexDirection: "row", alignItems: "center", gap: space.sm },
  roomName: { flex: 1, fontFamily: fonts.sans400, fontSize: 17, lineHeight: 22, color: colors.cream },
  roomValue: { fontFamily: fonts.sans400, fontSize: 15, lineHeight: 20, color: colors.soft, ...tabular },
  roomTrack: { marginTop: space.sm, marginRight: 26, height: 4, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.06)" },
  roomFill: { height: 4, borderRadius: 2, backgroundColor: colors.sand600 },
  itemRow: { flexDirection: "row", alignItems: "center", gap: space.md, paddingVertical: space.md },
  itemName: { flex: 1, fontFamily: fonts.sans400, fontSize: 17, lineHeight: 22, color: colors.cream },
  itemValue: { fontFamily: fonts.sans400, fontSize: 15, lineHeight: 20, color: colors.soft, ...tabular },
  actions: { flexDirection: "row", gap: space.sm },
  shareBtn: { width: 52, paddingHorizontal: 0 },
  cta: { flex: 1, paddingHorizontal: space.lg },
  ctaLabel: { fontSize: 15, lineHeight: 19, flexShrink: 1, textAlign: "center" },
});

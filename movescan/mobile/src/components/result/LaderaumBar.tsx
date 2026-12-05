import { useEffect, useRef, useState } from "react";
import { Animated, Easing, Pressable, StyleSheet, Text, View } from "react-native";
import type { Locale } from "@/domain/funFacts";
import { fmt, formatNumber, type Dict } from "@/lib/i18n";
import { CountUp } from "~/components/CountUp";
import { useReduceMotion } from "~/components/useReduceMotion";
import { vehicleName } from "~/lib/inventoryList";
import { labelFit, legendRooms, needsLegend, placeLabels, segmentDelays, type Laderaum } from "~/lib/laderaum";
import { colors, fonts, space } from "~/theme";

const GAP = 2;
const GROW = 300;

type Size = "full" | "card" | "mini";
const HEIGHT: Record<Size, number> = { full: 32, card: 40, mini: 8 };

/**
 * The Laderaum infographic: one bar as wide as the vehicle's load space, rooms largest first with direct labels
 * under them, the rest drawn as an outline with "x m³ frei". Above it, the vehicle and how full it is.
 * When a room is too narrow to name under its segment, a swatch legend below names them all.
 * Segments grow left to right after `delay` (100 ms apart, squeezed so all finish within 900 ms) and the load
 * counts up with them; Reduce Motion (or `animate={false}`) shows the final bar. One accessible sentence carries the values.
 * `card` (the share image) names the rooms in a swatch legend instead; `mini` is the bar alone (no labels) for
 * the edit footer and the waitlist recap.
 */
export function LaderaumBar({ model, t, locale, size = "full", animate = true, delay = 0, onRoom }: {
  model: Laderaum;
  t: Dict;
  locale: Locale;
  size?: Size;
  animate?: boolean;
  delay?: number;
  onRoom?: (room: string) => void;
}) {
  const reduce = useReduceMotion();
  const still = reduce || !animate;
  const [width, setWidth] = useState(0);
  const r = t.app.result;
  const vehicle = vehicleName(t, model);
  const spoken = model.vehicleCount > 1
    ? fmt(r.vehicleCount, { n: model.vehicleCount, vehicle: r.vehiclesSpoken[model.vehicle] })
    : r.vehiclesSpoken[model.vehicle];
  const a11y = fmt(r.barA11y, { volume: formatNumber(model.volumeM3, locale), vehicle: spoken, p: model.loadPct });
  const big = size === "card";
  const m3 = (v: number) => `${formatNumber(v, locale)} m³`;
  const delays = segmentDelays(model.segments.length, 100, GROW, 900);
  const total = (delays[delays.length - 1] ?? 0) + GROW;
  const placed = size === "full" && width > 0
    ? placeLabels(model.segments.map((s) => ({ start: s.start * width, width: s.width * width - GAP, name: s.room, value: m3(s.vol) })), width)
    : [];
  const card = legendRooms(model.segments);
  // With a legend, the labels under the bar are one even row of m³ and the legend carries every name.
  const legend = needsLegend(placed);

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={a11y}>
      {size !== "mini" ? (
        <View style={styles.head}>
          <Text style={[styles.vehicle, big && styles.vehicleBig]} numberOfLines={1}>{vehicle}</Text>
          <Text style={[styles.load, big && styles.loadBig]}>
            {still ? (
              formatNumber(model.loadPct, locale, 0)
            ) : (
              <CountUp value={model.loadPct} locale={locale} digits={0} duration={total} delay={delay} style={[styles.load, big && styles.loadBig]} />
            )}
            {fmt(r.load, { p: "" })}
          </Text>
        </View>
      ) : null}

      <View style={[styles.bar, { height: HEIGHT[size] }]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {width > 0
          ? model.segments.map((s, i) => (
              <GrowSegment
                key={s.room}
                left={s.start * width}
                width={Math.max(0, s.width * width - GAP)}
                color={s.tone}
                first={i === 0}
                last={i === model.segments.length - 1 && model.freeWidth < 0.001}
                radius={size === "mini" ? 4 : 6}
                still={still}
                delay={delay + delays[i]!}
                onPress={onRoom ? () => onRoom(s.room) : undefined}
              />
            ))
          : null}
        {width > 0 && model.freeWidth > 0.001 ? (
          <View
            style={[
              styles.free,
              { left: model.freeStart * width, width: model.freeWidth * width, borderTopLeftRadius: model.segments.length ? 0 : 6, borderBottomLeftRadius: model.segments.length ? 0 : 6 },
              size === "mini" && styles.freeMini,
            ]}
          >
            {size !== "mini" && labelFit(model.freeWidth * width, "", fmt(r.free, { v: formatNumber(model.freeM3, locale) })) !== "none" ? (
              <Text style={[styles.freeText, big && styles.freeTextBig]} numberOfLines={1}>
                {fmt(r.free, { v: formatNumber(model.freeM3, locale) })}
              </Text>
            ) : null}
          </View>
        ) : null}
      </View>

      {big ? (
        // The share card is read as a still picture: a two-column legend keeps every room named, where direct
        // labels would have to drop names under the narrow segments.
        <View style={styles.legend}>
          {card.shown.map((s) => (
            <View key={s.room} style={styles.legendRow}>
              <View style={[styles.swatch, { backgroundColor: s.tone }]} />
              <View style={styles.legendText}>
                <Text style={[styles.room, styles.roomBig]} numberOfLines={1}>{s.room}</Text>
                <Text style={[styles.value, styles.valueBig]} numberOfLines={1}>{m3(s.vol)}</Text>
              </View>
            </View>
          ))}
          {card.more > 0 ? (
            <View style={styles.legendRow}>
              <Text style={[styles.value, styles.valueBig, styles.more]}>{fmt(r.moreRooms, { n: card.more })}</Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {size === "full" && width > 0 ? (
        <View style={[styles.labels, legend && styles.labelsOneLine]}>
          {placed.map((p, i) => {
            const s = model.segments[i]!;
            if (!p) return null;
            const body = (
              <>
                {legend ? null : <Text style={styles.room} numberOfLines={1}>{p.fit === "full" ? s.room : " "}</Text>}
                <Text style={styles.value} numberOfLines={1}>{m3(s.vol)}</Text>
              </>
            );
            const at = { left: p.x, width: p.width + 8 };
            return onRoom ? (
              <Pressable key={s.room} onPress={() => onRoom(s.room)} style={[styles.label, at]}>{body}</Pressable>
            ) : (
              <View key={s.room} style={[styles.label, at]}>{body}</View>
            );
          })}
        </View>
      ) : null}

      {legend ? (
        // Some rooms are too narrow to name under their segment (a truck with small rooms): name them all here,
        // matched by swatch, so the bar keeps its identity without a guessing game.
        <View style={styles.names}>
          {model.segments.map((s) => (
            <View key={s.room} style={styles.nameItem}>
              <View style={[styles.swatch, styles.swatchInline, { backgroundColor: s.tone }]} />
              <Text style={styles.nameText} numberOfLines={1}>{s.room}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

function GrowSegment({ left, width, color, first, last, radius, still, delay, onPress }: {
  left: number; width: number; color: string; first: boolean; last: boolean; radius: number; still: boolean; delay: number; onPress?: () => void;
}) {
  const grow = useRef(new Animated.Value(still ? 1 : 0)).current;
  useEffect(() => {
    if (still) return grow.setValue(1);
    Animated.timing(grow, { toValue: 1, duration: GROW, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [grow, still, delay]);
  const shape = {
    left,
    width,
    backgroundColor: color,
    borderTopLeftRadius: first ? radius : 0,
    borderBottomLeftRadius: first ? radius : 0,
    borderTopRightRadius: last ? radius : 0,
    borderBottomRightRadius: last ? radius : 0,
  };
  const seg = <Animated.View style={[styles.segment, shape, { transform: [{ scaleX: grow }] }]} />;
  if (!onPress) return seg;
  return (
    <Pressable onPress={onPress} style={[styles.hit, { left, width }]} accessible={false}>
      <Animated.View style={[StyleSheet.absoluteFill, { ...shape, left: 0 }, { transform: [{ scaleX: grow }] }, styles.origin]} />
    </Pressable>
  );
}

const tabular = { fontVariant: ["tabular-nums" as const] };
const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: space.md, marginBottom: space.sm },
  vehicle: { flexShrink: 1, fontFamily: fonts.sans500, fontSize: 16, lineHeight: 21, color: colors.cream },
  vehicleBig: { fontSize: 20, lineHeight: 26 },
  load: { fontFamily: fonts.sans400, fontSize: 16, lineHeight: 21, color: colors.soft, ...tabular },
  loadBig: { fontSize: 20, lineHeight: 26 },
  bar: { position: "relative" },
  segment: { position: "absolute", top: 0, bottom: 0, transformOrigin: "left center" },
  hit: { position: "absolute", top: 0, bottom: 0 },
  origin: { transformOrigin: "left center" },
  free: {
    position: "absolute",
    top: 0,
    bottom: 0,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.28)",
    borderTopRightRadius: 6,
    borderBottomRightRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  freeMini: { borderTopRightRadius: 4, borderBottomRightRadius: 4, borderColor: "rgba(255,255,255,0.22)" },
  freeText: { fontFamily: fonts.sans400, fontSize: 13, lineHeight: 17, color: colors.muted, ...tabular },
  freeTextBig: { fontSize: 15, lineHeight: 19 },
  names: { flexDirection: "row", flexWrap: "wrap", columnGap: 14, rowGap: 6, marginTop: 6 },
  nameItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  nameText: { fontFamily: fonts.sans400, fontSize: 13, lineHeight: 18, color: colors.soft },
  more: { paddingLeft: 18 },
  legend: { flexDirection: "row", flexWrap: "wrap", marginTop: 14, rowGap: 10, columnGap: 16 },
  legendRow: { width: "46%", flexDirection: "row", alignItems: "flex-start", gap: 8 },
  legendText: { flexShrink: 1 },
  swatch: { width: 10, height: 10, borderRadius: 2, marginTop: 5 },
  swatchInline: { marginTop: 0 },
  labels: { height: 40, marginTop: space.sm, position: "relative" },
  labelsOneLine: { height: 20 },
  label: { position: "absolute", top: 0 },
  room: { fontFamily: fonts.sans400, fontSize: 13, lineHeight: 18, color: colors.soft },
  roomBig: { fontSize: 14, lineHeight: 19 },
  value: { fontFamily: fonts.sans400, fontSize: 13, lineHeight: 18, color: "rgba(255,255,255,0.5)", ...tabular },
  valueBig: { fontSize: 14, lineHeight: 19 },
});

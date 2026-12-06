import { StyleSheet, View } from "react-native";
import Svg, { Defs, Line, Pattern, Rect } from "react-native-svg";
import type { Laderaum } from "~/lib/laderaum";
import { colors } from "~/theme";

/**
 * The load space as one bar: the rooms in kraft tones (largest first), 2 pt apart, then the free space as a
 * hatched kraft outline. Decorative; the screen says the numbers in text.
 */
export function LoadBar({ model, height = 14 }: { model: Laderaum; height?: number }) {
  const segs = model.segments.filter((s) => s.width > 0.001);
  const r = height / 2;
  const n = segs.length + (model.freeWidth > 0.004 ? 1 : 0);
  return (
    <View style={[styles.row, { height }]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {segs.map((s, i) => (
        <View
          key={s.room}
          style={{
            flexGrow: s.width,
            flexBasis: 0,
            minWidth: 3,
            backgroundColor: s.color,
            borderTopLeftRadius: i === 0 ? r : 3,
            borderBottomLeftRadius: i === 0 ? r : 3,
            borderTopRightRadius: i === n - 1 ? r : 3,
            borderBottomRightRadius: i === n - 1 ? r : 3,
          }}
        />
      ))}
      {model.freeWidth > 0.004 ? (
        <View
          style={[
            styles.free,
            {
              flexGrow: model.freeWidth,
              borderTopLeftRadius: segs.length ? 3 : r,
              borderBottomLeftRadius: segs.length ? 3 : r,
              borderTopRightRadius: r,
              borderBottomRightRadius: r,
            },
          ]}
        >
          <Hatch />
        </View>
      ) : null}
    </View>
  );
}

/** Diagonal kraft lines, like the free space of a loading plan. */
function Hatch() {
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
      <Defs>
        <Pattern id="loadbar-hatch" patternUnits="userSpaceOnUse" width={6} height={6} patternTransform="rotate(45)">
          <Line x1={1} y1={0} x2={1} y2={6} stroke={colors.kraft} strokeOpacity={0.22} strokeWidth={2} />
        </Pattern>
      </Defs>
      <Rect x={0} y={0} width="100%" height="100%" fill="url(#loadbar-hatch)" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 2 },
  free: { flexBasis: 0, overflow: "hidden", borderWidth: 1, borderColor: "rgba(156,98,48,0.35)" },
});

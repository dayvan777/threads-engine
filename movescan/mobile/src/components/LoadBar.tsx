import { StyleSheet, View } from "react-native";
import type { Laderaum } from "~/lib/laderaum";
import { colors } from "~/theme";

/**
 * The load in one line: the vehicle's capacity as a track, the rooms in their colours largest first, the rest
 * empty. For the edit footer and the waitlist recap; the numbers beside it carry the meaning for VoiceOver.
 */
export function LoadBar({ model, height = 10, track = colors.mist }: { model: Laderaum; height?: number; track?: string }) {
  return (
    <View style={[styles.track, { height, borderRadius: height / 2, backgroundColor: track }]} accessible={false} importantForAccessibility="no-hide-descendants">
      {model.segments.map((s) => (
        <View key={s.room} style={{ width: `${s.width * 100}%`, backgroundColor: s.color }} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({ track: { flexDirection: "row", overflow: "hidden", gap: 2 } });

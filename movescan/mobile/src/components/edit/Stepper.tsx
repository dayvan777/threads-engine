import Minus from "lucide-react-native/icons/minus";
import Plus from "lucide-react-native/icons/plus";
import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import { MAX_QTY } from "~/lib/editList";
import { colors, fonts } from "~/theme";

const REPEAT_MS = 90;

/**
 * − n + with 32 pt round buttons (44 pt touch area). Minus greys out at 1 and never deletes; holding a button
 * repeats; the number is a field with the number pad for big counts. The number changes without animation.
 */
export function Stepper({ qty, onStep, onSet, labels }: {
  qty: number;
  onStep: (delta: 1 | -1) => void;
  onSet: (qty: number) => void;
  labels: { more: string; less: string; qty: string };
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const stop = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  };
  useEffect(() => stop, []);

  const button = (delta: 1 | -1) => {
    const disabled = delta < 0 ? qty <= 1 : qty >= MAX_QTY;
    const Glyph = delta < 0 ? Minus : Plus;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={delta < 0 ? labels.less : labels.more}
        accessibilityState={{ disabled }}
        disabled={disabled}
        hitSlop={6}
        onPress={() => onStep(delta)}
        onLongPress={() => {
          stop();
          timer.current = setInterval(() => onStep(delta), REPEAT_MS);
        }}
        delayLongPress={350}
        onPressOut={stop}
        style={({ pressed }) => [styles.btn, pressed && styles.pressed, disabled && styles.disabled]}
      >
        <Glyph size={16} color={colors.ink} strokeWidth={2.6} />
      </Pressable>
    );
  };

  return (
    <View style={styles.row}>
      {button(-1)}
      <TextInput
        accessibilityLabel={labels.qty}
        value={draft ?? String(qty)}
        onFocus={() => setDraft(String(qty))}
        onChangeText={(v) => setDraft(v.replace(/\D/g, "").slice(0, 3))}
        onEndEditing={() => {
          if (draft) onSet(parseInt(draft, 10));
          setDraft(null);
        }}
        keyboardType="number-pad"
        keyboardAppearance="light"
        selectTextOnFocus
        selectionColor={colors.ink}
        style={styles.num}
      />
      {button(1)}
    </View>
  );
}

const D = 32;
const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 2 },
  btn: { width: D, height: D, borderRadius: D / 2, backgroundColor: colors.white, alignItems: "center", justifyContent: "center" },
  pressed: { backgroundColor: colors.mistDeep },
  disabled: { opacity: 0.3 },
  num: {
    width: 40,
    height: 40,
    padding: 0,
    textAlign: "center",
    fontFamily: fonts.display800,
    fontSize: 18,
    color: colors.ink,
    fontVariant: ["tabular-nums"],
  },
});

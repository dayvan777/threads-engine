import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, fonts } from "~/theme";
import { SFIcon } from "~/ui/SFIcon";

/** A consent box on a white card: the whole card toggles; an error outlines it in red. */
export function Checkbox({ checked, label, error, onChange }: { checked: boolean; label: string; error?: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked }} onPress={() => onChange(!checked)}
      style={[styles.card, error && styles.error]}>
      <View style={[styles.box, checked && styles.boxOn]}>
        {checked ? <SFIcon name="checkmark" size={15} color={colors.white} weight="bold" /> : null}
      </View>
      <Text style={styles.text}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: "row", alignItems: "flex-start", gap: 12, padding: 16, borderRadius: 20, backgroundColor: colors.card, borderWidth: 1.5, borderColor: colors.card },
  error: { borderColor: colors.red },
  box: { width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: colors.ink, alignItems: "center", justifyContent: "center" },
  boxOn: { backgroundColor: colors.ink },
  text: { flex: 1, fontFamily: fonts.sans400, fontSize: 16, lineHeight: 22, color: colors.ink },
});

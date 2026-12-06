import type { ComponentProps } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { colors, fonts, space } from "~/theme";

/** A labelled input on a white field; the error line below reserves its height so nothing jumps. */
export function TextField({ label, error, style, ...input }: ComponentProps<typeof TextInput> & { label: string; error?: string | false }) {
  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.ink2}
        selectionColor={colors.kraft}
        keyboardAppearance="light"
        style={[styles.input, !!error && styles.invalid, style]}
        {...input}
      />
      <Text style={styles.error} accessibilityLiveRegion="polite">{error || ""}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontFamily: fonts.sans500, fontSize: 15, lineHeight: 20, color: colors.ink2, marginBottom: 6, marginLeft: 4 },
  input: {
    minHeight: 52,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.card,
    backgroundColor: colors.card,
    paddingHorizontal: space.lg,
    fontFamily: fonts.sans400,
    fontSize: 17,
    color: colors.ink,
  },
  invalid: { borderColor: colors.red },
  error: { fontFamily: fonts.sans500, fontSize: 13, lineHeight: 17, color: colors.red, minHeight: 18, marginTop: 4, marginLeft: 4 },
});

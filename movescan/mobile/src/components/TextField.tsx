import type { ComponentProps } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { colors, radius, space, type } from "~/theme";

/** A labelled input on coal-800; the error line below reserves its height so nothing jumps. */
export function TextField({ label, error, style, ...input }: ComponentProps<typeof TextInput> & { label: string; error?: string | false }) {
  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor="rgba(255,255,255,0.35)"
        selectionColor={colors.sand}
        keyboardAppearance="dark"
        style={[styles.input, !!error && styles.invalid, style]}
        {...input}
      />
      <Text style={styles.error} accessibilityLiveRegion="polite">{error || ""}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { ...type.ui, color: colors.text, marginBottom: space.sm },
  input: {
    minHeight: 50,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.coal800,
    paddingHorizontal: space.lg,
    fontFamily: type.body.fontFamily,
    fontSize: 17,
    color: colors.text,
  },
  invalid: { borderColor: colors.danger },
  error: { ...type.label, color: colors.danger, minHeight: 20, marginTop: space.xs },
});

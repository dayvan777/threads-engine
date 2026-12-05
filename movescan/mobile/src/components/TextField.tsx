import type { ComponentProps } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { colors, radius, space, type } from "~/theme";

/** A labelled input on an off-white field; the error line below reserves its height so nothing jumps. */
export function TextField({ label, error, style, ...input }: ComponentProps<typeof TextInput> & { label: string; error?: string | false }) {
  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.inkMuted}
        selectionColor={colors.ink}
        keyboardAppearance="light"
        style={[styles.input, !!error && styles.invalid, style]}
        {...input}
      />
      <Text style={styles.error} accessibilityLiveRegion="polite">{error || ""}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { ...type.ui, marginBottom: space.sm },
  input: {
    minHeight: 54,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.mist,
    backgroundColor: colors.mist,
    paddingHorizontal: space.lg,
    fontFamily: type.body.fontFamily,
    fontSize: 17,
    color: colors.ink,
  },
  invalid: { borderColor: colors.danger },
  error: { ...type.label, fontFamily: type.ui.fontFamily, color: colors.danger, minHeight: 20, marginTop: space.xs },
});

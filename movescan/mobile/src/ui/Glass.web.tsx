import type { ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

/** Web stand-in for Liquid Glass on system chrome: a solid translucent surface with the same edge and shadow. */
export function Glass({ children, style, dark }: {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  dark?: boolean;
  interactive?: boolean;
}) {
  return <View style={[dark ? styles.dark : styles.light, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  light: {
    backgroundColor: "rgba(255,255,255,0.78)",
    // @ts-expect-error web-only style
    backdropFilter: "blur(18px) saturate(1.7)",
    boxShadow: "0 0 0 0.5px rgba(0,0,0,0.06), 0 6px 24px rgba(0,0,0,0.09), inset 0 1px 0 rgba(255,255,255,0.9)",
  },
  dark: {
    backgroundColor: "rgba(30,28,26,0.38)",
    backdropFilter: "blur(18px) saturate(1.7)",
    boxShadow: "0 0 0 0.5px rgba(255,255,255,0.18), 0 6px 24px rgba(0,0,0,0.18), inset 0 1px 0 rgba(255,255,255,0.25)",
  },
});

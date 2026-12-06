import { GlassView, isLiquidGlassAvailable } from "expo-glass-effect";
import type { ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

const LIQUID = isLiquidGlassAvailable();

/**
 * Liquid Glass for system chrome only (floating buttons, the accessory bar, camera controls): never for content
 * cards. Before iOS 26 it is a plain translucent surface.
 */
export function Glass({ children, style, dark, interactive }: {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** On the camera image. */
  dark?: boolean;
  interactive?: boolean;
}) {
  if (LIQUID) {
    return (
      <GlassView glassEffectStyle="regular" colorScheme={dark ? "dark" : "light"} isInteractive={interactive} style={style}>
        {children}
      </GlassView>
    );
  }
  return <View style={[dark ? styles.dark : styles.light, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  light: {
    backgroundColor: "rgba(255,255,255,0.9)",
    shadowColor: "#000",
    shadowOpacity: 0.09,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  dark: { backgroundColor: "rgba(30,28,26,0.55)" },
});

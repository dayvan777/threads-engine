import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BrandMark } from "~/components/BrandMark";
import { space } from "~/theme";

/** Brand mark on the left, an optional control on the right, below the status bar. */
export function TopBar({ brand, right }: { brand: string; right?: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingTop: insets.top }]}>
      <BrandMark label={brand} />
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: space.xl },
});

import { SymbolView, type SymbolWeight } from "expo-symbols";
import type { StyleProp, ViewStyle } from "react-native";
import { colors } from "~/theme";
import type { SymbolName } from "./symbols";

/** An SF Symbol (system chrome and row affordances only; the objects are images). */
export function SFIcon({ name, size = 20, color = colors.ink, weight = "medium", style }: {
  name: SymbolName;
  size?: number;
  color?: string;
  weight?: SymbolWeight;
  style?: StyleProp<ViewStyle>;
}) {
  return <SymbolView name={name} size={size} tintColor={color} weight={weight} style={[{ width: size, height: size }, style]} />;
}

import { NativeTabs } from "expo-router/unstable-native-tabs";
import { AccessoryRow } from "./AccessoryRow";

/** The live sum above the tab bar (iOS draws the glass around it); shrinks to the volume when the bar minimises. */
export function InventoryAccessory() {
  const placement = NativeTabs.BottomAccessory.usePlacement();
  return <AccessoryRow compact={placement === "inline"} />;
}

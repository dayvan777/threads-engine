import { usePathname } from "expo-router";
import { TabList, TabSlot, TabTrigger, Tabs, type TabTriggerSlotProps } from "expo-router/ui";
import { forwardRef, type ComponentRef } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { InventoryAccessory } from "~/components/inventar/InventoryAccessory";
import { useScan } from "~/scan/ScanProvider";
import { useNewScan } from "~/scan/useNewScan";
import { colors, fonts } from "~/theme";
import { Glass } from "~/ui/Glass";
import { SFIcon } from "~/ui/SFIcon";
import type { SymbolName } from "~/ui/symbols";

/**
 * Web stand-in for the iOS 26 tab bar: the same floating glass group with three tabs, the round scan button
 * beside it and, on the inventory, the live-sum bar above it. Hidden before the first result.
 */
export default function TabsLayout() {
  const { t, state } = useScan();
  const newScan = useNewScan();
  const path = usePathname();
  const done = state.k === "done";
  return (
    <Tabs style={styles.flex}>
      <TabSlot />
      {done && path.startsWith("/inventar") ? (
        <Glass style={styles.accessory}>
          <InventoryAccessory />
        </Glass>
      ) : null}
      {done ? <View pointerEvents="none" style={styles.edge} /> : null}
      <View style={[styles.bar, !done && styles.hidden]}>
        <Glass style={styles.group}>
          <TabList style={styles.list}>
            <TabTrigger name="(umzug)" href="/" asChild>
              <TabButton icon="shippingbox" label={t.app.tabs.umzug} on={!path.startsWith("/inventar") && !path.startsWith("/helfer")} />
            </TabTrigger>
            <TabTrigger name="inventar" href="/inventar" asChild>
              <TabButton icon="list.bullet" label={t.app.tabs.inventar} on={path.startsWith("/inventar")} />
            </TabTrigger>
            <TabTrigger name="helfer" href="/helfer" asChild>
              <TabButton icon="person.2" label={t.app.tabs.helfer} on={path.startsWith("/helfer")} />
            </TabTrigger>
          </TabList>
        </Glass>
        <Pressable accessibilityRole="button" accessibilityLabel={t.app.tabs.scan} onPress={newScan}>
          <Glass style={styles.solo}>
            <SFIcon name="viewfinder" size={27} weight="medium" />
          </Glass>
        </Pressable>
      </View>
    </Tabs>
  );
}

const TabButton = forwardRef<ComponentRef<typeof View>, TabTriggerSlotProps & { icon: SymbolName; label: string; on: boolean }>(function TabButton({ icon, label, on, isFocused: _focused, ...props }, ref) {
  // Focus comes from the path: the trigger's own isFocused does not follow nested stacks on the web.
  const isFocused = on;
  return (
    <Pressable ref={ref} {...props} accessibilityRole="tab" accessibilityState={{ selected: !!isFocused }} style={[styles.tab, isFocused && styles.tabOn]}>
      <SFIcon name={icon} size={25} color={isFocused ? colors.kraft : "#3d3a37"} />
      <Text style={[styles.label, isFocused && styles.labelOn]}>{label}</Text>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hidden: { display: "none" },
  bar: { position: "absolute", left: 16, right: 16, bottom: 26, height: 64, flexDirection: "row", gap: 10 },
  group: { flex: 1, borderRadius: 32, padding: 4 },
  list: { flex: 1, flexDirection: "row" },
  tab: { flex: 1, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center", gap: 2 },
  tabOn: { backgroundColor: "rgba(0,0,0,0.065)" },
  label: { fontFamily: fonts.sans600, fontSize: 10.5, color: "#3d3a37" },
  labelOn: { color: colors.ink },
  solo: { width: 64, height: 64, borderRadius: 32, alignItems: "center", justifyContent: "center" },
  accessory: { position: "absolute", left: 16, right: 16, bottom: 102, height: 52, borderRadius: 26, zIndex: 2 },
  edge: {
    position: "absolute", left: 0, right: 0, bottom: 0, height: 110,
    backgroundImage: "linear-gradient(rgba(242,241,238,0), rgba(242,241,238,0.85) 45%, #F2F1EE)",
  },
});

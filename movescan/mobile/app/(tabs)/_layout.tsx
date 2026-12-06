import { usePathname } from "expo-router";
import { NativeTabs } from "expo-router/unstable-native-tabs";
import { useScan } from "~/scan/ScanProvider";
import { useNewScan } from "~/scan/useNewScan";
import { InventoryAccessory } from "~/components/inventar/InventoryAccessory";
import { colors, fonts } from "~/theme";

/**
 * Mein Umzug, Inventar, Helfer in the system tab bar (Liquid Glass on iOS 26), and the scan as its own round
 * button beside it (the search-role slot). The scan button never shows a screen of its own: it is `disabled`,
 * so a tap only reports the press, and that starts a new scan. Before the first result there is no tab bar.
 */
export default function TabsLayout() {
  const { t, state } = useScan();
  const newScan = useNewScan();
  const path = usePathname();
  const done = state.k === "done";
  return (
    <NativeTabs
      hidden={!done}
      minimizeBehavior="onScrollDown"
      tintColor={colors.kraft}
      labelStyle={{ fontFamily: fonts.sans600, fontSize: 10.5, color: colors.ink }}
    >
      <NativeTabs.Trigger name="(umzug)">
        <NativeTabs.Trigger.Icon sf="shippingbox" />
        <NativeTabs.Trigger.Label>{t.app.tabs.umzug}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="inventar">
        <NativeTabs.Trigger.Icon sf="list.bullet" />
        <NativeTabs.Trigger.Label>{t.app.tabs.inventar}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="helfer">
        <NativeTabs.Trigger.Icon sf="person.2" />
        <NativeTabs.Trigger.Label>{t.app.tabs.helfer}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger
        name="neu"
        role="search"
        disabled
        disableAutomaticSearchActivation
        accessibilityLabel={t.app.tabs.scan}
        listeners={{ tabPress: () => newScan() }}
      >
        <NativeTabs.Trigger.Icon sf="viewfinder" />
        <NativeTabs.Trigger.Label hidden>{t.app.tabs.scan}</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      {/* The live sum belongs to the inventory being edited. */}
      {done && path.startsWith("/inventar") ? (
        <NativeTabs.BottomAccessory>
          <InventoryAccessory />
        </NativeTabs.BottomAccessory>
      ) : null}
    </NativeTabs>
  );
}

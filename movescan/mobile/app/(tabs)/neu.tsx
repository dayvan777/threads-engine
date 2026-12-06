import { Redirect } from "expo-router";

/** The scan button's slot in the tab bar. It is disabled (a tap starts a new scan), so this never shows. */
export default function NewScanSlot() {
  return <Redirect href="/" />;
}

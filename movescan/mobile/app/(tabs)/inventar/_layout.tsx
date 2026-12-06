import { Stack } from "expo-router";
import { tabStackOptions } from "~/ui/tabStack";

export default function TabStack() {
  return <Stack screenOptions={tabStackOptions} />;
}

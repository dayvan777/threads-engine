import { Text, View } from "react-native";
import { DEFAULT_LOCALE, getDictionary } from "@/lib/i18n";

export default function Index() {
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
      <Text>{getDictionary(DEFAULT_LOCALE).brand}</Text>
    </View>
  );
}

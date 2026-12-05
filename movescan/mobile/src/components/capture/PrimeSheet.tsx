import { StyleSheet, Text, View } from "react-native";
import { Button } from "~/components/Button";
import { Icon } from "~/components/Icon";
import { Sheet } from "~/components/Sheet";
import type { Dict } from "@/lib/i18n";
import { colors, space, type } from "~/theme";

/** Shown once, before the iOS camera prompt; "Weiter" triggers the system alert right away. */
export function PrimeSheet({ c, onContinue, onPhotos }: {
  c: Dict["app"]["capture"];
  onContinue: () => void;
  onPhotos: () => void;
}) {
  return (
    <Sheet>
      <View style={styles.icon}><Icon name="camera" size={26} strokeWidth={2.2} /></View>
      <View style={styles.copy}>
        <Text style={type.sheetTitle} accessibilityRole="header">{c.prime.title}</Text>
        <Text style={[type.body, styles.text]}>{c.prime.text}</Text>
      </View>
      <View>
        <Button label={c.prime.cta} onPress={onContinue} />
        <Button variant="secondary" label={c.prime.photos} onPress={onPhotos} style={styles.secondary} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  copy: { gap: space.sm },
  text: { color: colors.inkSoft },
  secondary: { marginTop: space.sm },
  icon: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.yellow, alignItems: "center", justifyContent: "center" },
});

import { StyleSheet, Text, View } from "react-native";
import type { Dict } from "@/lib/i18n";
import { Sheet } from "~/components/Sheet";
import { colors, space, type } from "~/theme";
import { Button } from "~/ui/Button";
import { SFIcon } from "~/ui/SFIcon";

/** Shown once, before the iOS camera prompt; "Weiter" triggers the system alert right away. */
export function PrimeSheet({ c, onContinue, onPhotos }: {
  c: Dict["app"]["capture"];
  onContinue: () => void;
  onPhotos: () => void;
}) {
  return (
    <Sheet>
      <View style={styles.icon}><SFIcon name="camera.fill" size={24} color={colors.kraft} /></View>
      <View style={styles.copy}>
        <Text style={type.section} accessibilityRole="header">{c.prime.title}</Text>
        <Text style={type.lead}>{c.prime.text}</Text>
      </View>
      <View>
        <Button label={c.prime.cta} onPress={onContinue} />
        <Button variant="plain" label={c.prime.photos} onPress={onPhotos} style={styles.secondary} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  copy: { gap: space.sm },
  secondary: { marginTop: space.xs },
  icon: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.kraftTrack, alignItems: "center", justifyContent: "center" },
});

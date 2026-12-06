import { StyleSheet, Text, View } from "react-native";
import type { Dict } from "@/lib/i18n";
import { Sheet } from "~/components/Sheet";
import { space, type } from "~/theme";
import { Button } from "~/ui/Button";

/** Asked only when a recording is stopped before 15 s; the camera keeps recording meanwhile. */
export function ShortClipSheet({ c, onKeep, onFinish }: {
  c: Dict["app"]["capture"];
  onKeep: () => void;
  onFinish: () => void;
}) {
  return (
    <Sheet dim={false}>
      <View style={styles.copy}>
        <Text style={type.section} accessibilityRole="header">{c.short.title}</Text>
        <Text style={type.lead}>{c.short.text}</Text>
      </View>
      <View>
        <Button label={c.short.keep} onPress={onKeep} />
        <Button variant="secondary" label={c.short.finish} onPress={onFinish} style={styles.secondary} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  copy: { gap: space.sm },
  secondary: { marginTop: space.sm },
});

import { StyleSheet, Text, View } from "react-native";
import { Button } from "~/components/Button";
import { colors, type } from "~/theme";

/** Sheet title with a "Fertig"/"Abbrechen" text button on the right (iOS sheet convention). */
export function SheetHeader({ title, action, onAction }: { title: string; action: string; onAction: () => void }) {
  return (
    <View style={styles.row}>
      <Text style={[type.sheetTitle, styles.title]} accessibilityRole="header">{title}</Text>
      <Button variant="text" label={action} labelStyle={styles.action} onPress={onAction} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: -10 },
  title: { flex: 1 },
  action: { color: colors.sand },
});

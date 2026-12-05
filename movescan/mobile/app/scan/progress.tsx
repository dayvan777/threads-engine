import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { Button } from "~/components/Button";
import { useScan } from "~/scan/ScanProvider";
import { colors, space, type } from "~/theme";

// Placeholder so navigation from capture works; Task 6b replaces it with the real progress screen.
export default function ProgressScreen() {
  const router = useRouter();
  const { t, state, reset } = useScan();
  return (
    <View style={styles.screen}>
      <Text style={type.heading}>{state.k}</Text>
      <Button
        label={t.scan.newScan}
        onPress={() => {
          void reset();
          router.replace("/");
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.coal950, alignItems: "center", justifyContent: "center", gap: space.xxl },
});

import UserRound from "lucide-react-native/icons/user-round";
import { StyleSheet, View } from "react-native";
import { colors } from "~/theme";

/** One outline person per helper (the only pictogram on the result: it counts something real). */
export function HelperGlyphs({ n }: { n: number }) {
  return (
    <View style={styles.row} accessible={false} importantForAccessibility="no-hide-descendants">
      {Array.from({ length: n }, (_, i) => (
        <UserRound key={i} size={20} color={colors.cream} strokeWidth={1.6} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: "row", gap: 2 } });

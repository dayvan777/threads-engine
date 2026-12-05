import RotateCcw from "lucide-react-native/icons/rotate-ccw";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import type { Dict } from "@/lib/i18n";
import { Button } from "~/components/Button";
import { Footer } from "~/components/Footer";
import { TopBar } from "~/components/TopBar";
import { failureView } from "~/lib/failure";
import { colors, space, type } from "~/theme";

/** The web's Failed screen: what went wrong for this code, retry when it can help, else a new scan. */
export function FailedView({ t, code, onRetry, onNewScan }: { t: Dict; code: string; onRetry: () => void; onNewScan: () => void }) {
  const { text, canRetry } = failureView(code, t);
  return (
    <View style={styles.screen}>
      <TopBar brand={t.brand} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[type.title, styles.title]} accessibilityRole="header">{t.scan.failedTitle}</Text>
        <Text style={[type.lead, styles.lead]} accessibilityRole="alert">{text}</Text>
      </ScrollView>
      <Footer>
        {canRetry ? (
          <>
            <Button label={t.scan.retry} onPress={onRetry} icon={<RotateCcw size={20} color={colors.black} strokeWidth={2} />} />
            <Button variant="outline" label={t.scan.newScan} onPress={onNewScan} />
          </>
        ) : (
          <Button label={t.scan.newScan} onPress={onNewScan} />
        )}
      </Footer>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.coal950 },
  content: { flexGrow: 1, paddingHorizontal: space.xl, paddingBottom: space.x3 },
  title: { marginTop: space.x4 },
  lead: { marginTop: space.md },
});

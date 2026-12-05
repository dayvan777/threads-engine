import { Redirect, useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { Dict } from "@/lib/i18n";
import { Button } from "~/components/Button";
import { ResultView } from "~/components/result/ResultView";
import { ShareSheet } from "~/components/share/ShareSheet";
import { Sheet } from "~/components/Sheet";
import { goHome } from "~/scan/navigation";
import { useScan } from "~/scan/ScanProvider";
import { space, type, colors } from "~/theme";

/** The result of this scan (see ResultView), with edit, share and the waitlist. */
export default function ResultScreen() {
  const { state } = useScan();
  if (state.k === "consent") return <Redirect href="/" />;
  if (state.k !== "done") return <Redirect href="/scan/progress" />;
  return <Result scan={state.scan} result={state.result} />;
}

type Done = Extract<ReturnType<typeof useScan>["state"], { k: "done" }>;

function Result({ scan, result }: { scan: Done["scan"]; result: Done["result"] }) {
  const router = useRouter();
  const { t, locale, share, reset, previews, frameCount } = useScan();
  const [sheet, setSheet] = useState<"share" | "leave" | null>(null);
  const { items, totals, priceGuide } = result;

  return (
    <ResultView
      items={items}
      totals={totals}
      priceGuide={priceGuide}
      frames={previews}
      frameCount={frameCount}
      t={t}
      locale={locale}
      actions={{
        mode: "scan",
        onClose: () => setSheet("leave"),
        onEdit: () => router.push("/scan/edit"),
        onShare: () => setSheet("share"),
        onCta: () => router.push({ pathname: "/waitlist", params: { scan: scan.scanId } }),
      }}
      sheet={
        sheet === "share" ? (
          <ShareSheet
            items={items}
            totals={totals}
            priceGuide={priceGuide}
            shareSlug={scan.shareSlug}
            t={t}
            locale={locale}
            onShare={share}
            onClose={() => setSheet(null)}
          />
        ) : sheet === "leave" ? (
          <LeaveSheet
            c={t.app.result.leave}
            onKeep={() => setSheet(null)}
            onLeave={() => {
              void reset();
              goHome(router);
            }}
          />
        ) : null
      }
    />
  );
}

/** Closing the result forgets it on this phone (a new scan starts), so it asks first. */
function LeaveSheet({ c, onKeep, onLeave }: { c: Dict["app"]["result"]["leave"]; onKeep: () => void; onLeave: () => void }) {
  return (
    <Sheet onDismiss={onKeep} dismissLabel={c.keep}>
      <View style={styles.copy}>
        <Text style={type.sheetTitle} accessibilityRole="header">{c.title}</Text>
        <Text style={[type.body, styles.text]}>{c.text}</Text>
      </View>
      <View>
        <Button label={c.keep} onPress={onKeep} />
        <Button variant="secondary" label={c.confirm} onPress={onLeave} style={styles.secondary} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  copy: { gap: space.sm },
  text: { color: colors.inkSoft },
  secondary: { marginTop: space.sm },
});

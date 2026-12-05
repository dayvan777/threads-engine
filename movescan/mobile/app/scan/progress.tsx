import { launchImageLibraryAsync } from "expo-image-picker";
import { Redirect, useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { fmt, type Dict } from "@/lib/i18n";
import { Button } from "~/components/Button";
import { ConsentSheet } from "~/components/ConsentSheet";
import { FailedView } from "~/components/progress/FailedView";
import { Filmstrip } from "~/components/progress/Filmstrip";
import { QueuedView } from "~/components/progress/QueuedView";
import { Sheet } from "~/components/Sheet";
import { VanHero } from "~/components/VanHero";
import { computeTotals } from "@/domain/totals";
import { laderaum } from "~/lib/laderaum";
import { formatElapsed } from "~/lib/capture";
import { needsConsent, type FailAction } from "~/lib/failure";
import { MAX_PHOTOS } from "~/lib/frames";
import { filledTiles, progressView } from "~/lib/progress";
import type { State } from "~/lib/scanMachine";
import { goHome } from "~/scan/navigation";
import { useScan } from "~/scan/ScanProvider";
import { colors, fonts, radius, space, type } from "~/theme";

type Working = Extract<State, { k: "capture" | "preparing" | "uploading" | "analyzing" }>;

/** From "Scan starten" until the result: preparing, uploading, analysing; also the queued and failed ends. */
export default function ProgressScreen() {
  const router = useRouter();
  const { t, state, previews, retry, reset, accept, start, notifyEmail } = useScan();
  const newScan = () => {
    void reset();
    goHome(router);
  };

  // A new take or new photos uploads new material: the same consent sheet as on the welcome screen comes first.
  const [askConsent, setAskConsent] = useState<FailAction | null>(null);

  const onFailedAction = async (a: FailAction, consented = false) => {
    if (needsConsent(a) && !consented) return setAskConsent(a);
    switch (a) {
      case "retry": return retry();
      case "home": return newScan();
      case "refilm":
        void reset();
        accept();
        return router.replace("/scan/capture");
      case "photos": {
        const res = await launchImageLibraryAsync({ mediaTypes: ["images"], allowsMultipleSelection: true, selectionLimit: MAX_PHOTOS, orderedSelection: true });
        if (res.canceled || res.assets.length === 0) return;
        return start({ kind: "photos", uris: res.assets.slice(0, MAX_PHOTOS).map((x) => x.uri) });
      }
    }
  };

  switch (state.k) {
    case "consent": return <BackHome />;
    case "done": return <Redirect href="/scan/result" />;
    case "queued": return <QueuedView t={t} onSubmit={notifyEmail} onNewScan={newScan} />;
    case "failed":
      return (
        <>
          <FailedView t={t} code={state.code} frames={previews} onAction={(a) => void onFailedAction(a)} />
          {askConsent ? (
            <ConsentSheet
              onClose={() => setAskConsent(null)}
              onContinue={() => {
                const a = askConsent;
                setAskConsent(null);
                void onFailedAction(a, true);
              }}
            />
          ) : null}
        </>
      );
    default: return <WorkingView state={state} onCancel={newScan} />;
  }
}

/**
 * The scan was abandoned (cancelled Turnstile check, or opened with no scan): back to the welcome screen
 * without leaving this screen on the stack. Only while focused, so it does nothing after `newScan` already left.
 */
function BackHome() {
  const router = useRouter();
  useFocusEffect(useCallback(() => goHome(router), [router]));
  return null;
}

/** Seconds since `running` became true, ticking once a second; 0 while it is false. */
function useElapsed(running: boolean): number {
  const [sec, setSec] = useState(0);
  useEffect(() => {
    setSec(0);
    if (!running) return;
    const start = Date.now();
    const id = setInterval(() => setSec(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(id);
  }, [running]);
  return sec;
}

/** The empty van on the analysing screen: the load space the result will fill (nothing in it yet). */
const EMPTY = laderaum([], { ...computeTotals([]), vehicle: "van_3_5t" });

/**
 * Honest waiting: while uploading, the real count of frames up and the filmstrip lighting up tile by tile;
 * while analysing (one request, no progress to report), the frames, the time so far and what to expect.
 * The headline changes only when the stage does.
 */
function WorkingView({ state, onCancel }: { state: Working; onCancel: () => void }) {
  const { t, locale, previews, frameCount } = useScan();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [confirm, setConfirm] = useState(false);
  const p = t.app.progress;
  const view = progressView(state);
  const elapsed = useElapsed(view.phase === "analyzing");
  const title = view.phase === "preparing" ? p.preparing : view.phase === "uploading" ? p.uploading : p.analyzing;
  const big = view.phase === "uploading" ? fmt(p.uploadCount, { done: view.done, total: view.total }) : view.phase === "analyzing" ? formatElapsed(elapsed) : null;
  const spoken = view.phase === "uploading" ? big : view.phase === "analyzing" ? fmt(p.elapsedA11y, { s: elapsed }) : null;

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.block, { paddingTop: insets.top + space.xl }]}>
          <View accessible accessibilityLiveRegion="polite" accessibilityLabel={spoken ? `${title}, ${spoken}` : title} style={styles.head}>
            <Text style={styles.title} accessibilityRole="header">{title}</Text>
            {big ? <Text style={styles.big}>{big}</Text> : null}
          </View>
          <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            <VanHero model={EMPTY} t={t} locale={locale} width={width} maxHeight={220} pad={18} animate={false} free={false} />
          </View>
        </View>

        {previews.length > 0 ? (
          <View style={styles.strip}>
            <Filmstrip frames={previews} filled={filledTiles(view, previews.length || frameCount)} />
          </View>
        ) : null}

        <View style={styles.notes}>
          {view.phase === "uploading" ? <Text style={styles.note}>{p.uploadNote}</Text> : null}
          {view.phase === "analyzing" ? (
            <>
              <Text style={styles.note}>{p.expect}</Text>
              <Text style={styles.note}>{p.leave}</Text>
            </>
          ) : null}
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, space.lg) }]}>
        <Button variant="secondary" label={p.cancel.confirm} onPress={() => setConfirm(true)} />
      </View>
      {confirm ? <CancelSheet c={p.cancel} onKeep={() => setConfirm(false)} onCancel={onCancel} /> : null}
    </View>
  );
}

/** Asked before a running scan is abandoned; the scan keeps running meanwhile. */
function CancelSheet({ c, onKeep, onCancel }: {
  c: Dict["app"]["progress"]["cancel"];
  onKeep: () => void;
  onCancel: () => void;
}) {
  return (
    <Sheet onDismiss={onKeep} dismissLabel={c.keep}>
      <View style={styles.sheetCopy}>
        <Text style={type.sheetTitle} accessibilityRole="header">{c.title}</Text>
        <Text style={[type.body, styles.sheetText]}>{c.text}</Text>
      </View>
      <View>
        <Button label={c.keep} onPress={onKeep} />
        <Button variant="secondary" label={c.confirm} onPress={onCancel} style={styles.sheetSecondary} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  content: { flexGrow: 1, paddingBottom: space.xxl },
  block: { backgroundColor: colors.yellow, borderBottomLeftRadius: radius.block, borderBottomRightRadius: radius.block, paddingBottom: space.md },
  head: { paddingHorizontal: space.xl },
  title: { fontFamily: fonts.display800, fontSize: 30, lineHeight: 33, letterSpacing: -0.9, color: colors.ink },
  big: { marginTop: space.sm, fontFamily: fonts.display800, fontSize: 72, lineHeight: 74, letterSpacing: -3, color: colors.ink, fontVariant: ["tabular-nums"] },
  strip: { marginTop: space.xxl, paddingHorizontal: space.xl },
  notes: { marginTop: space.xl, gap: space.sm, paddingHorizontal: space.xl },
  note: { fontFamily: fonts.sans500, fontSize: 16, lineHeight: 22, color: colors.inkSoft },
  footer: { paddingHorizontal: space.xl, paddingTop: space.sm, backgroundColor: colors.paper },
  sheetCopy: { gap: space.sm },
  sheetText: { color: colors.inkSoft },
  sheetSecondary: { marginTop: space.sm },
});

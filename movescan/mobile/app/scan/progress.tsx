import { Redirect, useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Easing, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { fmt, type Dict } from "@/lib/i18n";
import { BrandMark } from "~/components/BrandMark";
import { Button } from "~/components/Button";
import { TopBar } from "~/components/capture/TopBar";
import { FailedView } from "~/components/progress/FailedView";
import { FrameStage } from "~/components/progress/FrameStage";
import { QueuedView } from "~/components/progress/QueuedView";
import { StepList } from "~/components/progress/StepList";
import { Sheet } from "~/components/Sheet";
import { useReduceMotion } from "~/components/useReduceMotion";
import { progressView } from "~/lib/progress";
import type { State } from "~/lib/scanMachine";
import { goHome } from "~/scan/navigation";
import { useScan } from "~/scan/ScanProvider";
import { colors, fonts, radius, space, type } from "~/theme";

type Working = Extract<State, { k: "capture" | "preparing" | "uploading" | "analyzing" }>;

/** From "Scan starten" until the result: preparing, uploading, analysing; also the queued and failed ends. */
export default function ProgressScreen() {
  const router = useRouter();
  const { t, state, retry, reset, notifyEmail } = useScan();
  const newScan = () => {
    void reset();
    goHome(router);
  };

  switch (state.k) {
    case "consent": return <BackHome />;
    case "done": return <Redirect href="/scan/result" />;
    case "queued": return <QueuedView t={t} onSubmit={notifyEmail} onNewScan={newScan} />;
    case "failed": return <FailedView t={t} code={state.code} onRetry={retry} onNewScan={newScan} />;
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

function WorkingView({ state, onCancel }: { state: Working; onCancel: () => void }) {
  const { t, previews } = useScan();
  const insets = useSafeAreaInsets();
  const [confirm, setConfirm] = useState(false);
  const c = t.app.progress.cancel;
  const reduce = useReduceMotion();
  const analyzing = state.k === "analyzing";

  // Seconds since analysis began (drives the eased value and the steps); resets if analysis restarts.
  const [since, setSince] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!analyzing) return setSince(null);
    const start = Date.now();
    setSince(start);
    setNow(start);
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [analyzing]);

  const steps = t.scan.analyzingSteps;
  const { phase, value, step } = progressView(state, since === null ? 0 : (now - since) / 1000, steps.length);
  const pct = Math.round(value * 100);
  const label =
    phase === "preparing" ? t.scan.preparing
      : phase === "uploading" && state.k === "uploading" ? fmt(t.scan.uploading, { done: state.done, total: state.total })
        : steps[Math.max(0, step)]!;

  const fill = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const to = Math.max(3, pct) / 100;
    if (reduce) return fill.setValue(to);
    Animated.timing(fill, { toValue: to, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [pct, reduce, fill]);

  return (
    <View style={styles.screen}>
      <View style={{ paddingTop: insets.top + space.sm }}>
        <TopBar closeLabel={c.confirm} onClose={() => setConfirm(true)} center={<BrandMark label={t.brand} />} />
      </View>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + space.xxl }]}>
        <FrameStage frames={previews} scanning={analyzing} t={t} />

        <View style={styles.center} accessible accessibilityLiveRegion="polite" accessibilityLabel={`${pct} %, ${label}`}>
          <Text style={styles.pct}>
            {pct}
            <Text style={styles.pctSign}>%</Text>
          </Text>
          <Text style={[type.heading, styles.title]} accessibilityRole="header">{t.scan.analyzingTitle}</Text>
          <View style={styles.track}>
            <Animated.View style={[styles.fill, { transform: [{ scaleX: fill }] }]} />
          </View>
          <Text style={styles.label}>{label}</Text>
        </View>

        <StepList steps={steps} step={analyzing ? step : -1} />
        {analyzing ? <Text style={styles.note}>{t.app.progress.note}</Text> : null}
      </ScrollView>
      {confirm ? <CancelSheet c={c} onKeep={() => setConfirm(false)} onCancel={onCancel} /> : null}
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
        <Button variant="text" label={c.confirm} onPress={onCancel} style={styles.sheetSecondary} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.coal950 },
  content: { flexGrow: 1, justifyContent: "center", paddingHorizontal: space.xl, paddingTop: space.lg, gap: space.xxl },
  center: { alignItems: "center" },
  pct: {
    fontFamily: fonts.display600,
    fontSize: 72,
    lineHeight: 76,
    letterSpacing: -3.2,
    color: colors.text,
    fontVariant: ["tabular-nums"],
  },
  pctSign: { fontSize: 40, letterSpacing: -1, color: "rgba(255,255,255,0.4)" },
  title: { marginTop: space.sm, textAlign: "center" },
  track: {
    marginTop: space.lg,
    alignSelf: "stretch",
    height: 6,
    borderRadius: radius.pill,
    overflow: "hidden",
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  fill: { flex: 1, borderRadius: radius.pill, backgroundColor: colors.sand, transformOrigin: "left center" },
  label: { ...type.bodyMuted, marginTop: space.md, minHeight: 21, textAlign: "center" },
  sheetCopy: { gap: space.sm },
  sheetText: { color: colors.soft },
  sheetSecondary: { marginTop: space.xs },
  note: { ...type.bodyMuted, color: "rgba(255,255,255,0.45)", textAlign: "center", marginTop: -space.sm },
});

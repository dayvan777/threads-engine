import { launchImageLibraryAsync } from "expo-image-picker";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { fmt } from "@/lib/i18n";
import { FailedView } from "~/components/progress/FailedView";
import { FrameGrid, type TileState } from "~/components/progress/FrameGrid";
import { QueuedView } from "~/components/progress/QueuedView";
import { formatElapsed } from "~/lib/capture";
import { plural } from "~/lib/crew";
import { needsConsent, type FailAction } from "~/lib/failure";
import { taggedRooms } from "~/lib/frameRooms";
import { MAX_PHOTOS } from "~/lib/frames";
import { objectForRoom } from "~/lib/objects";
import { progressView } from "~/lib/progress";
import type { State } from "~/lib/scanMachine";
import { goHome } from "~/scan/navigation";
import { useScan } from "~/scan/ScanProvider";
import { colors, fonts, space, tabular, type } from "~/theme";
import { Button } from "~/ui/Button";
import { confirmAction } from "~/ui/dialogs";
import { ObjectImage } from "~/ui/ObjectImage";

type Working = Extract<State, { k: "capture" | "preparing" | "uploading" | "analyzing" }>;

/** From "Scan starten" until the result: preparing, uploading, analysing; also the queued and failed ends. */
export default function ProgressScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ consented?: string }>();
  const { t, state, previews, retry, reset, start, notifyEmail, takeConsent } = useScan();
  const newScan = useCallback(() => {
    void reset();
    goHome(router);
  }, [reset, router]);

  const pickPhotos = useCallback(async () => {
    const res = await launchImageLibraryAsync({ mediaTypes: ["images"], allowsMultipleSelection: true, selectionLimit: MAX_PHOTOS, orderedSelection: true });
    if (res.canceled || res.assets.length === 0) return;
    start({ kind: "photos", uris: res.assets.slice(0, MAX_PHOTOS).map((x) => x.uri) });
  }, [start]);

  // Back from the consent sheet for new photos: open the library once. Only for a failed scan and only with the
  // grant the consent sheet just gave (one-shot, in memory): a deep link with the param alone starts nothing.
  const handled = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (params.consented !== "photos") return void (handled.current = undefined);
    if (handled.current === params.consented) return;
    handled.current = params.consented;
    router.setParams({ consented: undefined });
    if (takeConsent("photos") && state.k === "failed") void pickPhotos();
  }, [params.consented, pickPhotos, router, takeConsent, state.k]);

  // A new take or new photos uploads new material: the consent sheet comes first.
  const onFailedAction = (a: FailAction) => {
    switch (a) {
      case "retry": return retry();
      case "home": return newScan();
      case "refilm":
        // Consent over the tabs, then the camera (the consent sheet resets the failed scan).
        if (router.canDismiss()) router.dismissAll();
        return router.push({ pathname: "/consent", params: { next: "capture" } });
      case "photos":
        if (needsConsent(a)) return router.push({ pathname: "/consent", params: { next: "photos" } });
        return void pickPhotos();
    }
  };

  switch (state.k) {
    case "consent":
    case "done":
      return <BackHome />;
    case "queued": return <QueuedView t={t} onSubmit={notifyEmail} onNewScan={newScan} />;
    case "failed": return <FailedView t={t} code={state.code} frames={previews} onAction={onFailedAction} />;
    default: return <WorkingView state={state} onCancel={newScan} />;
  }
}

/**
 * The scan is done (Mein Umzug shows it) or was abandoned: back to the tabs without leaving this screen on the
 * stack. Only while focused, so it does nothing after `newScan` already left.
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

/**
 * Honest waiting. Uploading: the user's frames with the ones up ticked and the one going up outlined, the real
 * "Bild n von N" and a bar of the frames up. Analysing (one request, no progress to report): all frames ticked,
 * the time so far and that the app may be closed. Below, the rooms the user tagged with their frame counts;
 * nothing is shown as "found" before the result exists.
 */
function WorkingView({ state, onCancel }: { state: Working; onCancel: () => void }) {
  const { t, previews, frameCount, frameRooms } = useScan();
  const insets = useSafeAreaInsets();
  const p = t.app.progress;
  const c = t.app.capture;
  const view = progressView(state);
  const elapsed = useElapsed(view.phase === "analyzing");
  const total = view.phase === "uploading" ? view.total : frameCount || previews.length;
  const current = view.phase === "uploading" ? Math.min(view.done, total - 1) : null;
  const title = view.phase === "preparing" ? p.preparing : view.phase === "uploading" ? p.uploading : p.analyzing;
  const lead = view.phase === "analyzing" ? p.analyzingLead : view.phase === "uploading" ? p.uploadLead : null;
  const rooms = taggedRooms(frameRooms);
  const untagged = rooms.length > 0 ? frameRooms.filter((r) => !r).length : 0;

  const stateOf = (i: number): TileState => {
    if (view.phase === "analyzing") return "done";
    if (view.phase === "uploading") return i < view.done ? "done" : i === view.done ? "current" : "pending";
    return "pending";
  };

  const cancel = () =>
    confirmAction({ title: p.cancel.title, message: p.cancel.text, ok: p.cancel.confirm, cancel: p.cancel.keep, destructive: true, onOk: onCancel });

  const spoken =
    view.phase === "uploading"
      ? fmt(p.frameOf, { n: Math.min(view.done + 1, view.total), total: view.total })
      : view.phase === "analyzing"
        ? fmt(p.elapsed, { t: fmt(p.elapsedA11y, { s: elapsed }) })
        : null;

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 26 }]}>
        <View accessible accessibilityLiveRegion="polite" accessibilityLabel={[title, spoken].filter(Boolean).join(", ")}>
          <Text style={type.title2} accessibilityRole="header">{title}</Text>
          {lead ? <Text style={[styles.lead]}>{lead}</Text> : null}
        </View>

        {total > 0 ? (
          <View style={styles.grid}>
            <FrameGrid frames={previews} total={total} stateOf={stateOf} current={current} />
          </View>
        ) : null}

        {view.phase === "uploading" ? (
          <>
            <View style={styles.count} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
              <View style={styles.countLeft}>
                <Text style={styles.big}>{view.done}</Text>
                <Text style={styles.small}>{p.uploaded}</Text>
              </View>
              <Text style={type.sub}>{fmt(p.frameOf, { n: Math.min(view.done + 1, view.total), total: view.total })}</Text>
            </View>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${view.total ? (view.done / view.total) * 100 : 0}%` }]} />
            </View>
          </>
        ) : view.phase === "analyzing" ? (
          <View style={styles.count} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            <View style={styles.countLeft}>
              <Text style={styles.big}>{total}</Text>
              <Text style={styles.small}>{plural(p.analyzingFrames, total)}</Text>
            </View>
            <Text style={type.sub}>{fmt(p.elapsed, { t: formatElapsed(elapsed) })}</Text>
          </View>
        ) : null}

        {rooms.length > 0 ? (
          <View style={styles.rooms}>
            <Text style={styles.roomsTitle} accessibilityRole="header">{p.roomsTitle}</Text>
            {rooms.map((r, i) => (
              <View key={r.room} style={styles.room} accessible accessibilityLabel={`${r.room}, ${fmt(plural(c.roomFrames, r.frames), { n: r.frames })}`}>
                {i > 0 ? <View style={styles.sep} /> : null}
                <ObjectImage name={objectForRoom(r.room, [])} width={48} height={48} />
                <Text style={[type.bodyMedium, styles.flex]}>{r.room}</Text>
                <Text style={type.sub}>{fmt(plural(c.roomFrames, r.frames), { n: r.frames })}</Text>
              </View>
            ))}
            {untagged > 0 ? (
              <Text style={[type.rowSub, styles.untagged]}>{`${fmt(plural(c.roomFrames, untagged), { n: untagged })} ${p.untagged}`}</Text>
            ) : null}
          </View>
        ) : null}
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, space.lg) }]}>
        <Button variant="plain" label={p.cancel.confirm} onPress={cancel} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.card },
  content: { flexGrow: 1, paddingHorizontal: space.xl, paddingBottom: space.xxl },
  lead: { marginTop: 6, fontFamily: fonts.sans400, fontSize: 16, lineHeight: 21, color: colors.ink2 },
  grid: { marginTop: space.xl },
  count: { marginTop: 22, flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: space.md },
  countLeft: { flexDirection: "row", alignItems: "baseline", gap: 8, flexShrink: 1 },
  big: { fontFamily: fonts.display700, fontSize: 56, lineHeight: 60, letterSpacing: -1.7, color: colors.ink, fontVariant: tabular },
  small: { fontFamily: fonts.sans600, fontSize: 17, color: colors.ink, flexShrink: 1 },
  track: { marginTop: 12, height: 6, borderRadius: 3, backgroundColor: colors.fill, overflow: "hidden" },
  fill: { height: 6, borderRadius: 3, backgroundColor: colors.ink },
  rooms: { marginTop: 26 },
  roomsTitle: { fontFamily: fonts.sans600, fontSize: 15, color: colors.ink2, marginBottom: 4 },
  room: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 60 },
  sep: { position: "absolute", top: 0, left: 60, right: 0, height: StyleSheet.hairlineWidth, backgroundColor: colors.sep },
  flex: { flex: 1 },
  untagged: { marginTop: 8, marginLeft: 60 },
  footer: { paddingHorizontal: space.xl, paddingTop: space.sm, backgroundColor: colors.card },
});

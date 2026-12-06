import { CameraView, useCameraPermissions } from "expo-camera";
import { Image } from "expo-image";
import { launchImageLibraryAsync } from "expo-image-picker";
import { useKeepAwake } from "expo-keep-awake";
import { StatusBar } from "expo-status-bar";
import { Redirect, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { AppState, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets, type EdgeInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { fmt, type Dict } from "@/lib/i18n";
import { DeniedState } from "~/components/capture/DeniedState";
import { GuidancePill } from "~/components/capture/GuidancePill";
import { ModeSwitch } from "~/components/capture/ModeSwitch";
import { PrimeSheet } from "~/components/capture/PrimeSheet";
import { RecordButton } from "~/components/capture/RecordButton";
import { ReviewView } from "~/components/capture/ReviewView";
import { RoomChips } from "~/components/capture/RoomChips";
import { ShortClipSheet } from "~/components/capture/ShortClipSheet";
import { TipsSheet } from "~/components/capture/TipsSheet";
import { RecPill, TopBar } from "~/components/capture/TopBar";
import {
  MAX_VIDEO_SEC, formatElapsed, guidanceFor, shouldConfirmStop, showTargetHint, type CaptureMode,
} from "~/lib/capture";
import { plural } from "~/lib/crew";
import { frameRoomsForVideo, liveRoomFrames, markRoom, normaliseRoom, taggedRooms, type RoomMark } from "~/lib/frameRooms";
import { MAX_PHOTOS } from "~/lib/frames";
import { deleteCacheFiles } from "~/native/files";
import { secureStore } from "~/native/secureStore";
import { useScan, type ScanSource } from "~/scan/ScanProvider";
import { camera, colors, fonts, tabular } from "~/theme";
import { askText } from "~/ui/dialogs";
import { GlassButton } from "~/ui/GlassButton";
import { haptics } from "~/ui/haptics";
import { SFIcon } from "~/ui/SFIcon";

const TIPS_SEEN_KEY = "movescan.captureTipsSeen";
const NOTICE_MS = 3000;

/** Only reachable through the consent screen: a deep link without consent in this session goes home. */
export default function CaptureScreen() {
  const { state } = useScan();
  // Decided once on entry: the state moves on to "preparing" while this screen is being replaced.
  const [consented] = useState(state.k === "capture");
  if (!consented) return <Redirect href="/" />;
  return (
    <>
      {/* The camera chrome is dark: light status bar while it is on screen. */}
      <StatusBar style="light" />
      {/* Web demo build only (constant-folded away elsewhere): the example living room, filming at 0:42. */}
      {Platform.OS === "web" && process.env.EXPO_PUBLIC_DEMO === "1" ? <DemoCapture /> : <Capture />}
    </>
  );
}

/** The rooms offered as chips: the usual ones, then those the user added. */
function useRooms(c: Dict["app"]["capture"]) {
  const [extra, setExtra] = useState<string[]>([]);
  const rooms = [...c.rooms, ...extra.filter((r) => !c.rooms.includes(r))];
  const add = (name: string) => {
    const r = normaliseRoom(name);
    if (r && !rooms.includes(r)) setExtra((e) => [...e, r]);
    return r;
  };
  return { rooms, add };
}

function Capture() {
  useKeepAwake(); // a walk-through takes longer than the auto-lock delay
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t, start } = useScan();
  const c = t.app.capture;

  const [permission, requestPermission, getPermission] = useCameraPermissions();
  const cam = useRef<CameraView>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraFailed, setCameraFailed] = useState(false);
  const [mode, setMode] = useState<CaptureMode>("video");
  const [torch, setTorch] = useState(false);
  const [recordingSince, setRecordingSince] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [confirmStop, setConfirmStop] = useState(false);
  const [review, setReview] = useState<{ uri: string; durationSec: number } | null>(null);
  const [photos, setPhotos] = useState<{ uri: string; room: string | null }[]>([]);
  const [tips, setTips] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const { rooms, add } = useRooms(c);
  const [active, setActive] = useState<string | null>(null);
  const [timeline, setTimeline] = useState<RoomMark[]>([]);
  const discardRecording = useRef(false);
  const shooting = useRef(false);
  const since = useRef<number | null>(null);

  const granted = permission?.granted === true;
  const undetermined = permission?.status === "undetermined";
  const recording = recordingSince !== null;

  // Coming back from Settings with access granted drops straight into the viewfinder.
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") void getPermission();
    });
    return () => sub.remove();
  }, [getPermission]);

  useEffect(() => {
    if (!granted) return;
    let alive = true;
    secureStore.get(TIPS_SEEN_KEY).then((v) => alive && v !== "1" && setTips(true), () => {});
    return () => {
      alive = false;
    };
  }, [granted]);

  useEffect(() => {
    if (recordingSince === null) return;
    const id = setInterval(() => setElapsed((Date.now() - recordingSince) / 1000), 250);
    return () => clearInterval(id);
  }, [recordingSince]);

  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(null), NOTICE_MS);
    return () => clearTimeout(id);
  }, [notice]);

  /** A chip tap: the room from now on (while filming, a mark on the clip's timeline). */
  const pickRoom = useCallback((room: string | null) => {
    setActive(room);
    haptics.tick();
    if (since.current !== null) {
      const at = Math.max(0, (Date.now() - since.current) / 1000);
      setTimeline((tl) => markRoom(tl, at, room));
    }
  }, []);

  const addRoom = useCallback(() => {
    askText({
      title: c.roomPrompt,
      ok: t.app.edit.apply,
      cancel: t.app.inventar.cancel,
      onDone: (name) => {
        const r = add(name);
        if (r) pickRoom(r);
      },
    });
  }, [c.roomPrompt, t, add, pickRoom]);

  const begin = useCallback(
    (source: ScanSource) => {
      const keep = new Set(source.kind === "video" ? [source.uri] : source.uris);
      void deleteCacheFiles(photos.map((p) => p.uri).filter((u) => !keep.has(u)));
      haptics.impact();
      start(source);
      router.replace("/scan/progress");
    },
    [photos, start, router],
  );

  const beginPhotos = useCallback(
    (list: { uri: string; room: string | null }[]) => begin({ kind: "photos", uris: list.map((p) => p.uri), rooms: list.map((p) => p.room) }),
    [begin],
  );

  const close = useCallback(() => {
    if (recording) {
      discardRecording.current = true;
      cam.current?.stopRecording();
    }
    void deleteCacheFiles([...photos.map((p) => p.uri), ...(review ? [review.uri] : [])]);
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }, [recording, photos, review, router]);

  const pickFromLibrary = useCallback(async () => {
    const remaining = MAX_PHOTOS - photos.length;
    if (remaining <= 0) return setNotice(c.maxPhotos);
    const res = await launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      selectionLimit: remaining,
      orderedSelection: true,
    });
    if (res.canceled || res.assets.length === 0) return;
    // The picked batch belongs to the room chosen on the chips (if any).
    beginPhotos([...photos, ...res.assets.map((a) => ({ uri: a.uri, room: active }))].slice(0, MAX_PHOTOS));
  }, [photos, c.maxPhotos, active, beginPhotos]);

  const startRecording = useCallback(async () => {
    const camera = cam.current;
    if (!camera || !cameraReady) return;
    discardRecording.current = false;
    const t0 = Date.now();
    since.current = t0;
    setTimeline(active ? [{ atSec: 0, room: active }] : []);
    setElapsed(0);
    setRecordingSince(t0);
    haptics.impact();
    try {
      const res = await camera.recordAsync({ maxDuration: MAX_VIDEO_SEC });
      if (!res?.uri) return;
      if (discardRecording.current) return void deleteCacheFiles([res.uri]);
      setReview({ uri: res.uri, durationSec: (Date.now() - t0) / 1000 });
    } catch {
      setCameraFailed(true);
    } finally {
      since.current = null;
      setRecordingSince(null);
      setElapsed(0);
      setConfirmStop(false);
      setTorch(false);
    }
  }, [cameraReady, active]);

  const stopRecording = useCallback(() => {
    haptics.impact();
    cam.current?.stopRecording();
  }, []);

  const takePhoto = useCallback(async () => {
    const camera = cam.current;
    if (!camera || !cameraReady || shooting.current) return;
    if (photos.length >= MAX_PHOTOS) return setNotice(c.maxPhotos);
    shooting.current = true;
    try {
      const pic = await camera.takePictureAsync({ quality: 0.8 });
      setPhotos((p) => [...p, { uri: pic.uri, room: active }]);
    } catch {
      setCameraFailed(true);
    } finally {
      shooting.current = false;
    }
  }, [cameraReady, photos.length, c.maxPhotos, active]);

  const finishVideo = useCallback(() => {
    if (recordingSince === null) return;
    if (shouldConfirmStop((Date.now() - recordingSince) / 1000)) setConfirmStop(true);
    else stopRecording();
  }, [recordingSince, stopRecording]);

  const onShutter = useCallback(() => {
    if (mode === "photos") return void takePhoto();
    if (recordingSince === null) return void startRecording();
    finishVideo();
  }, [mode, recordingSince, takePhoto, startRecording, finishVideo]);

  const closeTips = useCallback(() => {
    setTips(false);
    void secureStore.set(TIPS_SEEN_KEY, "1").catch(() => {});
  }, []);

  if (review) {
    const tagged = taggedRooms(frameRoomsForVideo(timeline, review.durationSec)).map((r) => r.room);
    return (
      <ReviewView
        c={c}
        uri={review.uri}
        rooms={tagged.length ? tagged.join(" · ") : undefined}
        onClose={close}
        onStart={() => begin({ kind: "video", uri: review.uri, durationSec: review.durationSec, rooms: timeline })}
        onAgain={() => {
          void deleteCacheFiles([review.uri]);
          setReview(null);
          setTimeline([]);
          setCameraReady(false);
        }}
      />
    );
  }

  const live = granted && !cameraFailed;
  const blocked = permission !== null && !granted && !undetermined;
  const last = photos[photos.length - 1];
  const torchButton = <TorchButton on={torch} label={torch ? c.torchOff : c.torchOn} onPress={() => setTorch((v) => !v)} />;
  const doneButton = (onPress: () => void) => <GlassButton dark size={52} iconSize={21} icon="checkmark" label={c.done} onPress={onPress} />;
  const left = recording ? torchButton : last ? (
    <Thumb uri={last.uri} count={photos.length} label={c.library} onPress={() => void pickFromLibrary()} />
  ) : (
    <GlassButton dark size={52} iconSize={21} icon="photo.on.rectangle" label={c.library} onPress={() => void pickFromLibrary()} />
  );
  const right = recording ? doneButton(finishVideo) : mode === "photos" && last ? doneButton(() => beginPhotos(photos)) : torchButton;

  return (
    <View style={styles.screen}>
      {live ? (
        <CameraView
          ref={cam}
          style={StyleSheet.absoluteFill}
          facing="back"
          videoQuality="720p" // frames are at most 1024 px, more only costs storage and time
          mode={mode === "video" ? "video" : "picture"}
          mute // no audio track, so no microphone permission
          enableTorch={torch}
          onCameraReady={() => setCameraReady(true)}
          onMountError={() => setCameraFailed(true)}
        />
      ) : null}
      {blocked || cameraFailed ? (
        <View style={[styles.denied, { paddingTop: insets.top + 56 }]}>
          <DeniedState c={c} failed={cameraFailed && granted} onPhotos={() => void pickFromLibrary()} />
        </View>
      ) : null}

      {live ? (
        <Chrome
          c={c}
          insets={insets}
          guidance={notice ?? c.guidance[guidanceFor(elapsed, mode, recording)]}
          rooms={rooms}
          active={active}
          onPickRoom={pickRoom}
          onAddRoom={addRoom}
          left={left}
          right={right}
          shutter={
            <RecordButton
              mode={mode}
              recording={recording}
              disabled={!cameraReady}
              label={mode === "photos" ? c.shutter : recording ? c.stop : c.record}
              onPress={onShutter}
            />
          }
          line={
            recording ? (
              <LiveLine c={c} timeline={timeline} elapsed={elapsed} />
            ) : mode === "photos" && photos.length > 0 ? (
              <Text style={styles.line}>{photos.length === 1 ? c.photoCountOne : fmt(c.photoCount, { n: photos.length })}</Text>
            ) : (
              <ModeSwitch mode={mode} labels={{ video: c.modeVideo, photos: c.modePhotos }} onChange={setMode} />
            )
          }
        />
      ) : null}

      {undetermined ? (
        <PrimeSheet c={c} onContinue={() => void requestPermission()} onPhotos={() => void pickFromLibrary()} />
      ) : null}
      {tips && live ? <TipsSheet c={c} onClose={closeTips} /> : null}
      {confirmStop && recording ? (
        <ShortClipSheet c={c} onKeep={() => setConfirmStop(false)} onFinish={stopRecording} />
      ) : null}
      {/* Last, so close stays reachable above any sheet. */}
      <View style={[styles.top, { paddingTop: insets.top + 4 }]} pointerEvents="box-none">
        <TopBar
          closeLabel={c.close}
          onClose={close}
          center={recording ? <RecPill time={formatElapsed(elapsed)} hint={showTargetHint(elapsed, recording) ? c.target : undefined} /> : null}
          right={live ? <GlassButton dark icon="questionmark.circle" iconSize={21} label={c.tips} onPress={() => setTips(true)} /> : null}
        />
      </View>
    </View>
  );
}

/** "Wohnzimmer · 7 Bilder · insgesamt 12": what a stop right now would give. */
function LiveLine({ c, timeline, elapsed }: { c: Dict["app"]["capture"]; timeline: RoomMark[]; elapsed: number }) {
  const live = liveRoomFrames(timeline, elapsed);
  const parts = [
    live.room ? `${live.room} · ${fmt(plural(c.roomFrames, live.here), { n: live.here })}` : c.roomHint,
    ...(live.total > 0 ? [fmt(c.roomTotal, { n: live.total })] : []),
  ];
  return <Text style={styles.line} accessibilityLiveRegion="polite">{parts.join(" · ")}</Text>;
}

/** The torch: dark glass when off, white when on (as in the system camera). */
function TorchButton({ on, label, onPress }: { on: boolean; label: string; onPress: () => void }) {
  if (!on) return <GlassButton dark size={52} iconSize={21} icon="flashlight.on.fill" label={label} onPress={onPress} />;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: true }} onPress={onPress}
      style={({ pressed }) => [styles.torchOn, pressed && styles.pressed]}>
      <SFIcon name="flashlight.on.fill" size={21} color={colors.ink} />
    </Pressable>
  );
}

/** The last photo with the count; tapping adds more from the library. */
function Thumb({ uri, count, label, onPress }: { uri: string; count: number; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.thumb, pressed && styles.pressed]}>
      <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
      <View style={styles.badge}>
        <Text style={styles.badgeText}>{count}</Text>
      </View>
    </Pressable>
  );
}

/**
 * Everything over the viewfinder: soft scrims top and bottom so white text stays readable on any room, the
 * guidance line, the room chips, the shutter between two side controls, and the line under it.
 */
function Chrome({ c, insets, guidance, rooms, active, onPickRoom, onAddRoom, left, right, shutter, line }: {
  c: Dict["app"]["capture"];
  insets: EdgeInsets;
  guidance: string;
  rooms: string[];
  active: string | null;
  onPickRoom: (r: string | null) => void;
  onAddRoom: () => void;
  left: ReactNode;
  right: ReactNode;
  shutter: ReactNode;
  line: ReactNode;
}) {
  return (
    <>
      <Scrim top />
      <Scrim />
      <View style={[styles.bottom, { paddingBottom: insets.bottom + 14 }]} pointerEvents="box-none">
        <View style={styles.guidance} pointerEvents="none">
          <GuidancePill text={guidance} />
        </View>
        <RoomChips rooms={rooms} active={active} label={c.roomsLabel} addLabel={c.roomAdd} onPick={onPickRoom} onAdd={onAddRoom} />
        <View style={styles.controls}>
          <View style={styles.side}>{left}</View>
          {shutter}
          <View style={styles.side}>{right}</View>
        </View>
        <View style={styles.lineSlot}>{line}</View>
      </View>
    </>
  );
}

const SCRIM_TOP: [string, number][] = [["0", 0.38], ["1", 0]];
const SCRIM_BOTTOM: [string, number][] = [["0", 0], ["0.55", 0.55], ["1", 0.72]];

function Scrim({ top }: { top?: boolean }) {
  const id = top ? "scrim-top" : "scrim-bottom";
  return (
    <Svg style={top ? styles.scrimTop : styles.scrimBottom} width="100%" height="100%" pointerEvents="none">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          {(top ? SCRIM_TOP : SCRIM_BOTTOM).map(([offset, opacity]) => (
            <Stop key={offset} offset={offset} stopColor="#000" stopOpacity={opacity} />
          ))}
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

/** Web demo build only: the chrome over the example living room, filming the living room at 0:42. */
function DemoCapture() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useScan();
  const c = t.app.capture;
  // Guarded again here so the require is folded away (with the stills) in every other build.
  const viewfinder =
    Platform.OS === "web" && process.env.EXPO_PUBLIC_DEMO === "1"
      ? (require("~/demo/frames") as typeof import("~/demo/frames")).demoViewfinder()
      : "";
  const [active, setActive] = useState<string | null>(c.rooms[1] ?? null);
  const timeline: RoomMark[] = [{ atSec: 0, room: c.rooms[0] ?? null }, { atSec: 26, room: active }];
  const close = () => (router.canGoBack() ? router.back() : router.replace("/"));
  return (
    <View style={styles.screen}>
      <Image source={{ uri: viewfinder }} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition={{ top: "40%", left: "50%" }} />
      <Chrome
        c={c}
        insets={insets}
        guidance={c.guidance.pan}
        rooms={[...c.rooms]}
        active={active}
        onPickRoom={setActive}
        onAddRoom={() => {}}
        left={<TorchButton on={false} label={c.torchOn} onPress={() => {}} />}
        right={<GlassButton dark size={52} iconSize={21} icon="checkmark" label={c.done} onPress={() => {}} />}
        shutter={<RecordButton mode="video" recording label={c.stop} onPress={() => {}} />}
        line={<LiveLine c={c} timeline={timeline} elapsed={42} />}
      />
      <View style={[styles.top, { paddingTop: insets.top + 4 }]} pointerEvents="box-none">
        <TopBar
          closeLabel={c.close}
          onClose={close}
          center={<RecPill time="0:42" />}
          right={<GlassButton dark icon="questionmark.circle" iconSize={21} label={c.tips} onPress={() => {}} />}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: camera.bg, overflow: "hidden" },
  denied: { ...StyleSheet.absoluteFill, backgroundColor: camera.bg },
  top: { position: "absolute", top: 0, left: 0, right: 0 },
  scrimTop: { position: "absolute", top: 0, left: 0, right: 0, height: 150 },
  scrimBottom: { position: "absolute", bottom: 0, left: 0, right: 0, height: 330 },
  bottom: { position: "absolute", left: 0, right: 0, bottom: 0 },
  guidance: { marginBottom: 96, paddingHorizontal: 16 },
  controls: { marginTop: 30, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 34 },
  side: { width: 56, alignItems: "center" },
  lineSlot: { marginTop: 12, minHeight: 36, justifyContent: "center", alignItems: "center", paddingHorizontal: 16 },
  line: { fontFamily: fonts.sans400, fontSize: 14, lineHeight: 19, color: "rgba(255,255,255,0.85)", textAlign: "center", fontVariant: tabular },
  torchOn: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.white, alignItems: "center", justifyContent: "center" },
  thumb: { width: 52, height: 52, borderRadius: 12, overflow: "hidden", borderWidth: 2, borderColor: "rgba(255,255,255,0.9)" },
  badge: {
    position: "absolute", right: 3, bottom: 3, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 5,
    backgroundColor: "rgba(0,0,0,0.6)", alignItems: "center", justifyContent: "center",
  },
  badgeText: { fontFamily: fonts.sans600, fontSize: 11, color: camera.text, fontVariant: tabular },
  pressed: { opacity: 0.8 },
});

import { CameraView, useCameraPermissions } from "expo-camera";
import { launchImageLibraryAsync } from "expo-image-picker";
import { useKeepAwake } from "expo-keep-awake";
import { StatusBar } from "expo-status-bar";
import { Redirect, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { fmt } from "@/lib/i18n";
import { DeniedState } from "~/components/capture/DeniedState";
import { GuidancePill } from "~/components/capture/GuidancePill";
import { IconButton } from "~/components/capture/IconButton";
import { ModeSwitch } from "~/components/capture/ModeSwitch";
import { PrimeSheet } from "~/components/capture/PrimeSheet";
import { RecordButton } from "~/components/capture/RecordButton";
import { ReviewView } from "~/components/capture/ReviewView";
import { ShortClipSheet } from "~/components/capture/ShortClipSheet";
import { TipsSheet } from "~/components/capture/TipsSheet";
import { Pill, Timer, TopBar } from "~/components/capture/TopBar";
import {
  MAX_VIDEO_SEC, formatElapsed, guidanceFor, shouldConfirmStop, showTargetHint, type CaptureMode,
} from "~/lib/capture";
import { MAX_PHOTOS } from "~/lib/frames";
import { deleteCacheFiles } from "~/native/files";
import { secureStore } from "~/native/secureStore";
import { useScan, type ScanSource } from "~/scan/ScanProvider";
import { camera, space } from "~/theme";

const TIPS_SEEN_KEY = "movescan.captureTipsSeen";
const NOTICE_MS = 3000;

/** Only reachable through the consent screen: a deep link without consent in this session goes home. */
export default function CaptureScreen() {
  const { state } = useScan();
  // Decided once on entry: the state moves on to "preparing" while this screen is being replaced.
  const [consented] = useState(state.k === "capture");
  if (!consented) return <Redirect href="/" />;
  return <Capture />;
}

/** The camera chrome is dark: light status bar while it is on screen. */
function Capture() {
  return (
    <>
      <StatusBar style="light" />
      <CaptureBody />
    </>
  );
}

function CaptureBody() {
  useKeepAwake(); // a walk-through takes longer than the auto-lock delay
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t, start } = useScan();
  const c = t.app.capture;

  const [permission, requestPermission, getPermission] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraFailed, setCameraFailed] = useState(false);
  const [mode, setMode] = useState<CaptureMode>("video");
  const [torch, setTorch] = useState(false);
  const [recordingSince, setRecordingSince] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [confirmStop, setConfirmStop] = useState(false);
  const [review, setReview] = useState<{ uri: string; durationSec: number } | null>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  const [tips, setTips] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const discardRecording = useRef(false);
  const shooting = useRef(false);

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

  const begin = useCallback(
    (source: ScanSource) => {
      const keep = new Set(source.kind === "video" ? [source.uri] : source.uris);
      void deleteCacheFiles(photos.filter((u) => !keep.has(u)));
      start(source);
      router.replace("/scan/progress");
    },
    [photos, start, router],
  );

  const close = useCallback(() => {
    if (recording) {
      discardRecording.current = true;
      camera.current?.stopRecording();
    }
    void deleteCacheFiles([...photos, ...(review ? [review.uri] : [])]);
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
    begin({ kind: "photos", uris: [...photos, ...res.assets.map((a) => a.uri)].slice(0, MAX_PHOTOS) });
  }, [photos, c.maxPhotos, begin]);

  const startRecording = useCallback(async () => {
    const cam = camera.current;
    if (!cam || !cameraReady) return;
    discardRecording.current = false;
    const since = Date.now();
    setElapsed(0);
    setRecordingSince(since);
    try {
      const res = await cam.recordAsync({ maxDuration: MAX_VIDEO_SEC });
      if (!res?.uri) return;
      if (discardRecording.current) return void deleteCacheFiles([res.uri]);
      setReview({ uri: res.uri, durationSec: (Date.now() - since) / 1000 });
    } catch {
      setCameraFailed(true);
    } finally {
      setRecordingSince(null);
      setElapsed(0);
      setConfirmStop(false);
      setTorch(false);
    }
  }, [cameraReady]);

  const takePhoto = useCallback(async () => {
    const cam = camera.current;
    if (!cam || !cameraReady || shooting.current) return;
    if (photos.length >= MAX_PHOTOS) return setNotice(c.maxPhotos);
    shooting.current = true;
    try {
      const pic = await cam.takePictureAsync({ quality: 0.8 });
      setPhotos((p) => [...p, pic.uri]);
    } catch {
      setCameraFailed(true);
    } finally {
      shooting.current = false;
    }
  }, [cameraReady, photos.length, c.maxPhotos]);

  const onShutter = useCallback(() => {
    if (mode === "photos") return void takePhoto();
    if (recordingSince === null) return void startRecording();
    if (shouldConfirmStop((Date.now() - recordingSince) / 1000)) setConfirmStop(true);
    else camera.current?.stopRecording();
  }, [mode, recordingSince, takePhoto, startRecording]);

  const closeTips = useCallback(() => {
    setTips(false);
    void secureStore.set(TIPS_SEEN_KEY, "1").catch(() => {});
  }, []);

  if (review) {
    return (
      <ReviewView
        c={c}
        uri={review.uri}
        onClose={close}
        onStart={() => begin({ kind: "video", uri: review.uri, durationSec: review.durationSec })}
        onAgain={() => {
          void deleteCacheFiles([review.uri]);
          setReview(null);
          setCameraReady(false);
        }}
      />
    );
  }

  const live = granted && !cameraFailed;
  const blocked = permission !== null && !granted && !undetermined;
  const center =
    mode === "video" ? (
      live ? <Timer text={formatElapsed(elapsed)} hint={showTargetHint(elapsed, recording) ? c.target : undefined} /> : null
    ) : photos.length > 0 ? (
      <Pill label={photos.length === 1 ? c.photoCountOne : fmt(c.photoCount, { n: photos.length })} />
    ) : null;
  const right =
    mode === "photos" && photos.length > 0 ? (
      <Pill primary label={c.done} onPress={() => begin({ kind: "photos", uris: photos })} />
    ) : live && !recording ? (
      <Pill label={c.tips} onPress={() => setTips(true)} />
    ) : null;

  return (
    <View style={styles.screen}>
      <View style={styles.viewfinder}>
        {live ? (
          <CameraView
            ref={camera}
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
          <View style={styles.guidance} pointerEvents="none">
            <GuidancePill text={notice ?? c.guidance[guidanceFor(elapsed, mode, recording)]} />
          </View>
        ) : null}
      </View>

      {live ? (
        <View style={[styles.band, { paddingBottom: insets.bottom + space.md }]}>
          <View style={styles.switch}>
            {recording ? null : (
              <ModeSwitch mode={mode} labels={{ video: c.modeVideo, photos: c.modePhotos }} onChange={setMode} />
            )}
          </View>
          <View style={styles.controls}>
            <View style={styles.side}>
              {recording ? null : <IconButton icon="image" label={c.library} onPress={() => void pickFromLibrary()} />}
            </View>
            <RecordButton
              mode={mode}
              recording={recording}
              disabled={!cameraReady}
              label={mode === "photos" ? c.shutter : recording ? c.stop : c.record}
              onPress={onShutter}
            />
            <View style={styles.side}>
              <IconButton round icon="flashlight" label={torch ? c.torchOff : c.torchOn} active={torch}
                onPress={() => setTorch((v) => !v)} />
            </View>
          </View>
        </View>
      ) : null}

      {undetermined ? (
        <PrimeSheet c={c} onContinue={() => void requestPermission()} onPhotos={() => void pickFromLibrary()} />
      ) : null}
      {tips && live && !recording ? <TipsSheet c={c} onClose={closeTips} /> : null}
      {confirmStop && recording ? (
        <ShortClipSheet c={c} onKeep={() => setConfirmStop(false)} onFinish={() => camera.current?.stopRecording()} />
      ) : null}
      {/* Last, so close stays reachable above any sheet. */}
      <View style={[styles.top, { paddingTop: insets.top + space.sm }]} pointerEvents="box-none">
        <TopBar closeLabel={c.close} onClose={close} center={center} right={right} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: camera.bg },
  viewfinder: { flex: 1, backgroundColor: "#000000", overflow: "hidden" },
  denied: { ...StyleSheet.absoluteFill, backgroundColor: camera.bg },
  top: { position: "absolute", top: 0, left: 0, right: 0 },
  guidance: { position: "absolute", left: 0, right: 0, bottom: space.lg },
  band: { backgroundColor: camera.bg, paddingTop: space.sm },
  switch: { minHeight: 44, justifyContent: "center" },
  controls: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: space.x3, marginTop: space.sm },
  side: { width: 48, alignItems: "center" },
});

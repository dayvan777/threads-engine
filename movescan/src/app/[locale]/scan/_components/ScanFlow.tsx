"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ApiError, api, session, type Outcome, type Session } from "@/client/api";
import { MAX_PHOTOS, VideoDecodeError, extractVideoFrames, resizeImages } from "@/client/extractFrames";
import type { Item, Totals } from "@/domain/inventory";
import type { Locale } from "@/domain/funFacts";
import type { Dict } from "@/lib/i18n";
import type { FailReason } from "@/server/store/types";
import { Turnstile } from "@/components/Turnstile";
import { track } from "@/lib/analytics";
import { Capture, type CaptureMode } from "./Capture";
import { Consent } from "./Consent";
import { Failed } from "./Failed";
import { InventoryEditor } from "./InventoryEditor";
import { Progress } from "./Progress";
import { QueuedEmailForm } from "./QueuedEmailForm";
import { Result } from "./Result";

type CaptureError = { title: string; hint?: string; toPhotos?: boolean };
type State =
  | { k: "loading" }
  | { k: "consent" }
  | { k: "capture"; mode: CaptureMode; error: CaptureError | null }
  | { k: "progress"; phase: "preparing" | "uploading" | "analyzing"; uploaded: number; total: number }
  | { k: "result"; items: Item[]; totals: Totals }
  | { k: "edit"; items: Item[]; back: State | null }
  | { k: "queued" }
  | { k: "failed"; reason: FailReason };

const RETRYABLE: FailReason[] = ["refused", "no_items", "invalid_output", "ai_error"];

export function ScanFlow({ t, locale, defaultCountry, firmSlug }: { t: Dict; locale: Locale; defaultCountry: string; firmSlug?: string }) {
  const [state, setRaw] = useState<State>({ k: "loading" });
  const kind = useRef<State["k"]>("loading");
  // Moving to another step cross-fades through a View Transition; updates within a step stay instant.
  const setState = useCallback((next: State) => {
    const prev = kind.current;
    kind.current = next.k;
    type VT = { ready: Promise<void>; finished: Promise<void>; updateCallbackDone: Promise<void> };
    const doc = document as Document & { startViewTransition?: (cb: () => void) => VT };
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prev === next.k || prev === "loading" || calm || !doc.startViewTransition) return setRaw(next);
    const vt = doc.startViewTransition(() => flushSync(() => setRaw(next)));
    // A newer step can interrupt this one; the state update still happens, only the animation is skipped.
    for (const p of [vt.ready, vt.finished, vt.updateCallbackDone]) p.catch(() => {});
  }, []);
  const [thumbs, setThumbs] = useState<string[]>([]);
  const sess = useRef<Session | null>(null);
  const [active, setActive] = useState<Session | null>(null);
  const setSession = useCallback((v: Session | null) => {
    sess.current = v;
    setActive(v);
    if (v) session.save(v);
    else session.clear();
  }, []);
  const captcha = useRef("");
  const onToken = useCallback((tok: string) => { captcha.current = tok; }, []);

  const apply = useCallback((o: Outcome) => {
    switch (o.status) {
      case "done":
        track("scan_completed", { volume: o.totals.volumeM3, items: o.totals.itemCount });
        return setState({ k: "result", items: o.items, totals: o.totals });
      case "queued": return setState({ k: "queued" });
      case "failed":
        track("scan_failed", { reason: o.reason });
        return setState({ k: "failed", reason: o.reason });
      case "analyzing": return setState({ k: "progress", phase: "analyzing", uploaded: 0, total: 0 });
      case "created": return setState({ k: "consent" });
    }
  }, [setState]);

  // Resume a scan from this device.
  useEffect(() => {
    const s = session.load();
    const fresh = () => {
      setSession(null);
      setState({ k: "consent" });
    };
    if (!s) {
      queueMicrotask(fresh);
      return;
    }
    api.get(s.scanId, s.editToken)
      .then((o) => {
        setSession(s);
        apply(o);
      })
      .catch(fresh);
  }, [apply, setSession, setState]);

  // While another request analyses this scan, poll for the outcome.
  useEffect(() => {
    if (state.k !== "progress" || state.phase !== "analyzing" || !sess.current) return;
    const s = sess.current;
    const id = setInterval(() => {
      api.get(s.scanId, s.editToken).then((o) => { if (o.status !== "analyzing") apply(o); }).catch(() => {});
    }, 4000);
    return () => clearInterval(id);
  }, [state, apply]);

  useEffect(() => () => thumbs.forEach((u) => URL.revokeObjectURL(u)), [thumbs]);

  const errorText = (e: unknown): CaptureError => {
    const code = e instanceof ApiError ? e.code : "network";
    if (code === "device_limit") return { title: t.scan.limitDevice };
    if (code === "ip_limit") return { title: t.scan.limitIp };
    if (code === "captcha") return { title: t.scan.captchaError };
    return { title: t.scan.networkError };
  };

  async function analyze(s: Session) {
    setState({ k: "progress", phase: "analyzing", uploaded: 0, total: 0 });
    try {
      apply(await api.analyze(s.scanId, s.editToken));
    } catch {
      // The request may still finish server-side; polling picks it up.
    }
  }

  async function onFiles(mode: CaptureMode, files: File[]) {
    if (mode === "photos" && files.length > MAX_PHOTOS) {
      return setState({ k: "capture", mode, error: { title: t.scan.tooManyPhotos } });
    }
    track("scan_started", { mode, files: files.length });
    setState({ k: "progress", phase: "preparing", uploaded: 0, total: 0 });
    let blobs: Blob[];
    try {
      blobs = mode === "video" ? await extractVideoFrames(files[0]!) : await resizeImages(files);
    } catch (e) {
      return setState({
        k: "capture",
        mode,
        error: e instanceof VideoDecodeError || mode === "video"
          ? { title: t.scan.videoError, hint: t.scan.videoErrorHint, toPhotos: true }
          : { title: t.errors.generic },
      });
    }
    setThumbs(blobs.map((b) => URL.createObjectURL(b)));

    let s: Session;
    try {
      const c = await api.create({ turnstileToken: captcha.current, locale, frameCount: blobs.length, ...(firmSlug ? { firmSlug } : {}) });
      s = { scanId: c.scanId, editToken: c.editToken, shareSlug: c.shareSlug };
      setSession(s);
      setState({ k: "progress", phase: "uploading", uploaded: 0, total: blobs.length });
      await api.upload(c.uploadUrls, blobs, (n) =>
        setState({ k: "progress", phase: "uploading", uploaded: n, total: blobs.length }),
      );
    } catch (e) {
      return setState({ k: "capture", mode, error: errorText(e) });
    }
    await analyze(s);
  }

  const newScan = () => {
    setSession(null);
    setThumbs([]);
    setState({ k: "consent" });
  };

  const save = async (items: Item[]) => {
    const s = sess.current!;
    const r = await api.saveItems(s.scanId, s.editToken, items);
    setState({ k: "result", items: r.items, totals: r.totals });
  };

  switch (state.k) {
    case "loading":
      return <div className="min-h-dvh bg-night" />;
    case "consent":
      return <Consent t={t} onAccept={() => setState({ k: "capture", mode: "video", error: null })} />;
    case "capture":
      return (
        <>
          <Capture
            t={t}
            locale={locale}
            mode={state.mode}
            error={state.error}
            onMode={(mode) => setState({ k: "capture", mode, error: null })}
            onFiles={(f) => onFiles(state.mode, f)}
          />
          <div className="fixed inset-x-0 top-2 flex justify-center"><Turnstile onToken={onToken} /></div>
        </>
      );
    case "progress":
      return <Progress t={t} phase={state.phase} uploaded={state.uploaded} total={state.total} thumbs={thumbs} />;
    case "result":
      return (
        <Result
          t={t} locale={locale} items={state.items} totals={state.totals}
          scanId={active!.scanId} editToken={active!.editToken} shareSlug={active!.shareSlug}
          defaultCountry={defaultCountry}
          photos={thumbs}
          onEdit={() => setState({ k: "edit", items: state.items, back: state })}
          onNewScan={newScan}
        />
      );
    case "edit":
      return (
        <InventoryEditor
          t={t} locale={locale} initial={state.items}
          onCancel={state.back ? () => setState(state.back!) : undefined}
          onSave={save}
        />
      );
    case "queued":
      return <QueuedEmailForm t={t} onSubmit={(email) => api.notify(active!.scanId, active!.editToken, email).then(() => {})} />;
    case "failed":
      return (
        <Failed
          t={t} reason={state.reason}
          onRetry={RETRYABLE.includes(state.reason) && active ? () => analyze(active) : null}
          onManual={() => setState({ k: "edit", items: [], back: state })}
          onNewScan={newScan}
        />
      );
  }
}

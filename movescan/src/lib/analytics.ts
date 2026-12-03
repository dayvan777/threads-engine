export type TrackEvent =
  | "scan_started" | "scan_completed" | "scan_failed" | "share_clicked" | "waitlist_joined" | "provider_interest";

type Client = { capture(event: string, props?: Record<string, unknown>): void };

/** Analytics stays a no-op until `grant()` (cookie consent). Nothing is loaded before that. */
export function createTracker(load: () => Promise<Client | null>) {
  let client: Client | null = null;
  return {
    async grant() {
      client ??= await load();
    },
    revoke() {
      client = null;
    },
    track(event: TrackEvent, props?: Record<string, unknown>) {
      client?.capture(event, props);
    },
  };
}

async function loadPosthog(): Promise<Client | null> {
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!key || typeof window === "undefined") return null;
  const { default: posthog } = await import("posthog-js");
  posthog.init(key, {
    api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://eu.i.posthog.com",
    persistence: "localStorage+cookie",
    autocapture: false,
    capture_pageview: true,
    disable_session_recording: true,
  });
  return posthog;
}

export const analytics = createTracker(loadPosthog);
export const track = analytics.track;

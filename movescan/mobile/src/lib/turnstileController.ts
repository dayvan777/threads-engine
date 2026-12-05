import type { TurnstileEvent } from "./turnstileMessage";

type Options = {
  onToken: (token: string) => void;
  onError: (code: "captcha") => void;
  /** The user closed the interactive check. */
  onCancel: () => void;
  /** Without a token by then, the (invisible) check has failed. */
  timeoutMs: number;
  /** How long the user has to solve an interactive check before it fails the same way. */
  interactiveTimeoutMs: number;
};

/**
 * Settle/timeout logic for one Turnstile request. Until something settles, a timeout runs: the short
 * one while the check is invisible, the long one while it waits for the user. An error or a cancel
 * settles for good; a token settles until the token expires.
 */
export function createTurnstileController({ onToken, onError, onCancel, timeoutMs, interactiveTimeoutMs }: Options) {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let settled: "token" | "error" | "cancelled" | null = null;
  let interactive = false;
  const final = () => settled === "error" || settled === "cancelled";

  const clear = () => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
  };
  const arm = () => {
    clear();
    if (settled) return;
    timer = setTimeout(() => {
      timer = null;
      fail();
    }, interactive ? interactiveTimeoutMs : timeoutMs);
  };
  const fail = () => {
    if (final()) return;
    settled = "error";
    clear();
    onError("captcha");
  };

  return {
    start: arm,
    handle(ev: TurnstileEvent) {
      if (final()) return;
      switch (ev.kind) {
        case "token":
          settled = "token";
          interactive = false;
          clear();
          onToken(ev.token);
          break;
        case "interaction":
          interactive = ev.active;
          arm();
          break;
        case "error":
          fail();
          break;
        case "expired":
          settled = null;
          arm();
          break;
      }
    },
    cancel() {
      if (final()) return;
      settled = "cancelled";
      clear();
      onCancel();
    },
    dispose: clear,
  };
}

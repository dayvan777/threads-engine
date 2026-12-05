import type { TurnstileEvent } from "./turnstileMessage";

type Options = {
  onToken: (token: string) => void;
  onError: (code: "captcha") => void;
  timeoutMs: number;
};

/**
 * Settle/timeout logic for one Turnstile request. The timeout runs only while
 * no interaction is pending and nothing has settled; an error settles for good,
 * a token settles until the token expires.
 */
export function createTurnstileController({ onToken, onError, timeoutMs }: Options) {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let settled: "token" | "error" | null = null;
  let interactive = false;

  const clear = () => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
  };
  const arm = () => {
    clear();
    if (settled || interactive) return;
    timer = setTimeout(() => {
      timer = null;
      fail();
    }, timeoutMs);
  };
  const fail = () => {
    if (settled === "error") return;
    settled = "error";
    clear();
    onError("captcha");
  };

  return {
    start: arm,
    handle(ev: TurnstileEvent) {
      if (settled === "error") return;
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
    dispose: clear,
  };
}

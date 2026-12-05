export type TurnstileEvent =
  | { kind: "token"; token: string }
  | { kind: "interaction"; active: boolean }
  | { kind: "error" }
  | { kind: "expired" };

/** Parses a WebView message; anything unrecognised returns null (noise). */
export function parseTurnstileMessage(raw: unknown): TurnstileEvent | null {
  if (typeof raw !== "string") return null;
  let m: unknown;
  try {
    m = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof m !== "object" || m === null) return null;
  const o = m as Record<string, unknown>;
  switch (o.type) {
    case "token":
      return typeof o.token === "string" && o.token.length > 0 ? { kind: "token", token: o.token } : null;
    case "interaction":
      return { kind: "interaction", active: o.active === true };
    case "error":
      return { kind: "error" };
    case "expired":
      return { kind: "expired" };
    default:
      return null;
  }
}

export function turnstileHtml(siteKey: string): string {
  const key = JSON.stringify(siteKey).replace(/</g, "\\u003c");
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">
<style>html,body{margin:0;background:#12100e;display:flex;align-items:center;justify-content:center;height:100%}</style>
<script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" async defer></script></head>
<body><div id="w"></div><script>
function post(o){window.ReactNativeWebView.postMessage(JSON.stringify(o))}
var id;
function init(){
  if(!window.turnstile){return setTimeout(init,100)}
  id=turnstile.render("#w",{sitekey:${key},appearance:"interaction-only",
    callback:function(t){post({type:"token",token:t})},
    "before-interactive-callback":function(){post({type:"interaction",active:true})},
    "after-interactive-callback":function(){post({type:"interaction",active:false})},
    "error-callback":function(){post({type:"error"})},
    "expired-callback":function(){post({type:"expired"})}});
}
init();
</script></body></html>`;
}

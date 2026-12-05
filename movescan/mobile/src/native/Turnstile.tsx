import { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { WebView, type WebViewMessageEvent } from "react-native-webview";
import { parseTurnstileMessage, turnstileHtml } from "~/lib/turnstileMessage";

const TIMEOUT_MS = 15_000;
const COPY = {
  de: "Kurz bestätigen, dass du kein Bot bist",
  en: "Quick check that you're not a bot",
} as const;

type Props = {
  onToken: (token: string) => void;
  onError: (code: "captcha") => void;
  locale: "de" | "en";
  siteKey?: string;
  baseUrl?: string;
};

/**
 * Obtains a Cloudflare Turnstile token. Invisible unless Turnstile asks for a tap
 * (interaction-only), then shown as a centred card. No site key → reports "" at once.
 */
export function TurnstileToken({
  onToken,
  onError,
  locale,
  siteKey = process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY,
  baseUrl = process.env.EXPO_PUBLIC_API_URL,
}: Props) {
  const [interactive, setInteractive] = useState(false);
  const [nonce, setNonce] = useState(0);
  const onTokenRef = useRef(onToken);
  const onErrorRef = useRef(onError);
  onTokenRef.current = onToken;
  onErrorRef.current = onError;

  useEffect(() => {
    if (!siteKey) onTokenRef.current("");
  }, [siteKey]);

  useEffect(() => {
    if (!siteKey || interactive) return;
    const t = setTimeout(() => onErrorRef.current("captcha"), TIMEOUT_MS);
    return () => clearTimeout(t);
  }, [siteKey, interactive, nonce]);

  const onMessage = useCallback((e: WebViewMessageEvent) => {
    const ev = parseTurnstileMessage(e.nativeEvent.data);
    if (!ev) return;
    if (ev.kind === "token") {
      setInteractive(false);
      onTokenRef.current(ev.token);
    } else if (ev.kind === "interaction") setInteractive(ev.active);
    else if (ev.kind === "error") onErrorRef.current("captcha");
    else setNonce((n) => n + 1); // expired: re-request
  }, []);

  if (!siteKey) return null;

  return (
    <View pointerEvents={interactive ? "auto" : "none"} style={interactive ? styles.backdrop : styles.hidden}>
      <View style={interactive ? styles.card : styles.hidden}>
        {interactive ? <Text style={styles.text}>{COPY[locale]}</Text> : null}
        <WebView
          key={nonce}
          originWhitelist={["*"]}
          source={{ html: turnstileHtml(siteKey), baseUrl }}
          onMessage={onMessage}
          onError={() => onErrorRef.current("captcha")}
          style={interactive ? styles.web : styles.hiddenWeb}
          scrollEnabled={false}
          javaScriptEnabled
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: "rgba(0,0,0,0.6)",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 100,
  },
  card: { width: 300, minHeight: 80, backgroundColor: "#12100e", borderRadius: 12, padding: 12, gap: 8 },
  text: { color: "#f3eee8", fontSize: 14 },
  web: { width: 276, height: 65, backgroundColor: "transparent" },
  hidden: { position: "absolute", width: 1, height: 1, opacity: 0 },
  hiddenWeb: { width: 1, height: 1, opacity: 0 },
});

import "server-only";
import type { Locale } from "@/domain/funFacts";

export type MailKind = "ready" | "expired";
export type Mailer = (to: string, locale: Locale, kind: MailKind, url: string) => Promise<void>;

const COPY: Record<Locale, Record<MailKind, { subject: string; body: string; cta: string }>> = {
  de: {
    ready: { subject: "Dein Umzugsscan ist fertig", body: "Die KI hat deine Wohnung durchgezählt. Hier ist dein Ergebnis:", cta: "Ergebnis ansehen" },
    expired: { subject: "Dein Umzugsscan konnte nicht starten", body: "Leider war zu viel los, und deine Bilder sind nach 24 Stunden abgelaufen. Ein neuer Scan dauert nur eine Minute:", cta: "Neu scannen" },
  },
  en: {
    ready: { subject: "Your move scan is ready", body: "The AI has counted your place. Here's your result:", cta: "See result" },
    expired: { subject: "Your move scan couldn't start", body: "It was too busy, and your images expired after 24 hours. A new scan takes a minute:", cta: "Scan again" },
  },
};

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export function resendMailer(apiKey: string | undefined, from: string): Mailer {
  return async (to, locale, kind, url) => {
    const c = COPY[locale][kind];
    if (!apiKey) {
      console.warn(`[mail] RESEND_API_KEY missing — skipped "${kind}" email`);
      return;
    }
    const html = `<div style="font-family:system-ui,sans-serif;max-width:480px;margin:auto;color:#172033">
<p style="font-size:16px;line-height:1.5">${esc(c.body)}</p>
<p><a href="${esc(url)}" style="display:inline-block;background:#e8bd8c;color:#111111;padding:12px 22px;border-radius:999px;font-weight:600;text-decoration:none">${esc(c.cta)}</a></p>
<p style="font-size:12px;color:#64748b">Movescan</p></div>`;
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
      body: JSON.stringify({ from, to, subject: c.subject, html, text: `${c.body}\n${url}` }),
    });
    if (!res.ok) throw new Error(`resend ${res.status}`);
  };
}

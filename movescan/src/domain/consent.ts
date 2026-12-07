/**
 * Consent the user ticks before their contact data, inventory and scan photos go to moving firms. The client shows exactly
 * this text and sends it back; the server stores it with the request and rejects a mismatch (so what was shown is what was
 * consented to). Requests stored earlier keep the text they were sent with.
 */
export const CONSENT_TEXT_DE =
  "Ich willige ein, dass meine Kontaktdaten, Adressen, der Umzugszeitraum, die Inventarliste und die Fotos aus dem Scan " +
  "(bis zu 24 Stunden nach dem Scan) an Umzugsfirmen weitergegeben werden, die mir ein Festpreis-Angebot erstellen. " +
  "Die Weitergabe erfolgt nur zu diesem Zweck. Ich kann die Einwilligung jederzeit widerrufen.";

export const CONSENT_TEXT_EN =
  "I consent to my contact details, addresses, moving window, inventory list and the photos from the scan (up to 24 hours " +
  "after the scan) being passed on to moving firms that prepare a fixed-price offer for me. The data is shared for this " +
  "purpose only. I can withdraw my consent at any time.";

export const consentTextFor = (locale: "de" | "en") => (locale === "de" ? CONSENT_TEXT_DE : CONSENT_TEXT_EN);

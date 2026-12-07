import type { Locale } from "@/domain/funFacts";
import { DATA_SOURCES, sourceLine } from "./dataSources";

type Section = { h: string; p: string[] };

export const PRIVACY: Record<Locale, { title: string; draft: string; sections: Section[] }> = {
  de: {
    title: "Datenschutzerklärung",
    draft: "Entwurf — vor Livegang rechtlich prüfen.",
    sections: [
      { h: "Verantwortlicher", p: ["Siehe Impressum."] },
      { h: "Was wir beim Scan verarbeiten", p: [
        "Dein Video verlässt dein Gerät nicht. Dein Browser zieht bis zu 24 Einzelbilder (bzw. bis zu 30 Fotos) heraus, verkleinert sie und lädt nur diese hoch.",
        "Die Einzelbilder werden in einem nicht öffentlichen Speicher (Supabase, EU-Region) abgelegt, einmal von der KI ausgewertet und spätestens 24 Stunden nach dem Scan automatisch gelöscht.",
        "Gespeichert bleiben die erkannte Inventarliste und die berechneten Werte. Die öffentliche Teilen-Seite zeigt nur diese Liste — keine Bilder, keine Adresse.",
        "Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO (Bereitstellung des von dir angeforderten Scans).",
      ] },
      { h: "Auftragsverarbeiter", p: [
        "Supabase Inc. — Datenbank und Bildspeicher (EU-Region).",
        "Anthropic PBC — KI-Auswertung der Einzelbilder. Übermittlung in die USA auf Grundlage des EU-US Data Privacy Framework bzw. Standardvertragsklauseln. Anthropic nutzt API-Daten nicht zum Training.",
        "Vercel Inc. — Hosting und Auslieferung der Website.",
        "Cloudflare Inc. — Turnstile-Sicherheitsprüfung gegen Missbrauch (Art. 6 Abs. 1 lit. f DSGVO).",
        "Resend Inc. — Versand von E-Mails, wenn du deine Adresse angibst.",
        "Functional Software Inc. (Sentry) — technische Fehlerberichte ohne personenbezogene Inhalte.",
        "PostHog Inc. (EU-Server) — Nutzungsstatistik, nur nach deiner Einwilligung (Art. 6 Abs. 1 lit. a DSGVO, § 25 TDDDG). Widerruf jederzeit durch Löschen der Website-Daten in deinem Browser.",
      ] },
      { h: "Missbrauchsschutz", p: [
        "Wir speichern ein zufälliges Geräte-Cookie und einen gesalzenen Hash deiner IP-Adresse, um die Zahl kostenloser Scans pro Tag zu begrenzen (Art. 6 Abs. 1 lit. f DSGVO).",
      ] },
      { h: "Warteliste und Partner-Interesse", p: [
        "Wenn du dich einträgst, speichern wir E-Mail, Land, PLZ und ggf. Umzugsmonat bzw. Name, Telefon, PLZ und Fahrzeug, um dich zum Start zu kontaktieren (Art. 6 Abs. 1 lit. a DSGVO). Austragen jederzeit per E-Mail an die Adresse im Impressum.",
      ] },
      { h: "Deine Rechte", p: [
        "Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung, Datenübertragbarkeit und Widerspruch sowie auf Beschwerde bei einer Datenschutz-Aufsichtsbehörde.",
      ] },
      { h: DATA_SOURCES.de.h, p: DATA_SOURCES.de.lines.map((l) => `${sourceLine(l)}. ${l.note}`) },
    ],
  },
  en: {
    title: "Privacy policy",
    draft: "Draft — legal review required before launch.",
    sections: [
      { h: "Controller", p: ["See the imprint."] },
      { h: "What we process during a scan", p: [
        "Your video never leaves your device. Your browser extracts up to 24 still frames (or up to 30 photos), shrinks them and uploads only those.",
        "The frames are stored in a private bucket (Supabase, EU region), analysed once by the AI and deleted automatically no later than 24 hours after the scan.",
        "We keep the detected inventory and the calculated values. The public share page shows only this list — no images, no address.",
        "Legal basis: Art. 6(1)(b) GDPR (providing the scan you requested).",
      ] },
      { h: "Processors", p: [
        "Supabase Inc. — database and image storage (EU region).",
        "Anthropic PBC — AI analysis of the frames. Transfer to the USA under the EU-US Data Privacy Framework or standard contractual clauses. Anthropic does not train on API data.",
        "Vercel Inc. — hosting and delivery of the website.",
        "Cloudflare Inc. — Turnstile security check against abuse (Art. 6(1)(f) GDPR).",
        "Resend Inc. — sending emails when you give us your address.",
        "Functional Software Inc. (Sentry) — technical error reports without personal content.",
        "PostHog Inc. (EU servers) — usage analytics, only with your consent (Art. 6(1)(a) GDPR, § 25 TDDDG). Withdraw any time by clearing this site's data in your browser.",
      ] },
      { h: "Abuse protection", p: [
        "We store a random device cookie and a salted hash of your IP address to limit the number of free scans per day (Art. 6(1)(f) GDPR).",
      ] },
      { h: "Waitlist and partner interest", p: [
        "When you sign up we store your email, country, postcode and optional moving month, or name, phone, postcode and vehicle, to contact you at launch (Art. 6(1)(a) GDPR). Unsubscribe any time by emailing the address in the imprint.",
      ] },
      { h: "Your rights", p: [
        "You have the right of access, rectification, erasure, restriction, data portability and objection, and the right to complain to a data protection authority.",
      ] },
      { h: DATA_SOURCES.en.h, p: DATA_SOURCES.en.lines.map((l) => `${sourceLine(l)}. ${l.note}`) },
    ],
  },
};

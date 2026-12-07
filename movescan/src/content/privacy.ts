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
        "Die Einzelbilder werden in einem nicht öffentlichen Speicher (Supabase, EU-Region) abgelegt, einmal von der KI ausgewertet und spätestens 24 Stunden nach dem Scan automatisch gelöscht. Fragst du vorher Festpreise an und willigst ein, können die angefragten Umzugsfirmen die Bilder bis dahin ansehen (siehe Festpreis-Anfragen).",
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
      { h: "Festpreis-Anfragen", p: [
        "Wenn du Festpreise anfragst, speichern wir deinen Namen, deine Telefonnummer und E-Mail-Adresse, beide Adressen (Straße, PLZ, Etage, Aufzug, Halteverbot), den Umzugszeitraum, ob du Kartons möchtest, eine Kopie der Inventarliste und den Text deiner Einwilligung mit Zeitpunkt.",
        "Empfänger: Umzugsfirmen, die wir vor ihrer ersten Anfrage freigeschaltet haben — höchstens drei Firmen, deren Einsatzgebiet deine Auszugsadresse abdeckt, oder nur die Firma, über deren Link du gescannt hast. Sie sehen die Angaben und, solange sie noch vorhanden sind, die Bilder aus dem Scan.",
        "Zweck: Die Firmen erstellen dir damit ein Festpreis-Angebot. Fragst du eine Buchung an, nutzt die gewählte Firma die Angaben, um den Termin mit dir zu bestätigen oder abzusagen. Firmen, die nicht gewählt wurden oder abgelehnt haben, sehen Adressen, Kontaktdaten und Bilder danach nicht mehr.",
        "Rechtsgrundlage: deine Einwilligung (Art. 6 Abs. 1 lit. a DSGVO). Du kannst sie jederzeit widerrufen: solange keine Buchung angefragt ist, mit „Anfrage zurückziehen“, sonst per E-Mail an die Adresse im Impressum.",
        "Speicherdauer: Ziehst du die Anfrage zurück, kann keine Firma gefragt werden, fragst du neu an oder sagt die Firma eine Buchung ab, wird die Anfrage beendet und Kontaktdaten und Straßen werden aus ihr entfernt. PLZ, Etagen, Zeitraum und Inventarliste bleiben gespeichert. Für gebuchte Anfragen gibt es keine automatische Löschung; du kannst sie jederzeit über die Adresse im Impressum verlangen.",
        "Auf deinem Gerät merkt sich die Website bzw. App die Anfrage (Kennung, Adressen, Zeitraum, Buchung), ohne Kontaktdaten.",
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
        "The frames are stored in a private bucket (Supabase, EU region), analysed once by the AI and deleted automatically no later than 24 hours after the scan. If you ask for fixed prices before then and consent, the moving firms you asked can view the frames until that point (see Fixed-price requests).",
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
      { h: "Fixed-price requests", p: [
        "When you ask for fixed prices we store your name, phone number and email address, both addresses (street, postcode, floor, lift, parking zone), the moving window, whether you want boxes, a copy of the inventory list and the text of your consent with its time.",
        "Recipients: moving firms that we activated before their first request — at most three firms whose service area covers your moving-out address, or only the firm whose link you scanned with. They see these details and, while they still exist, the frames from the scan.",
        "Purpose: the firms use them to prepare a fixed-price offer for you. If you request a booking, the chosen firm uses the details to confirm or cancel the date with you. Firms that were not chosen or declined no longer see addresses, contact details and frames afterwards.",
        "Legal basis: your consent (Art. 6(1)(a) GDPR). You can withdraw it at any time: with \"Withdraw request\" while no booking has been requested, otherwise by emailing the address in the imprint.",
        "Retention: if you withdraw the request, no firm can be asked, you ask again, or the firm cancels a booking, the request is closed and contact details and streets are removed from it. Postcodes, floors, moving window and inventory list stay stored. Booked requests are not deleted automatically; you can ask for deletion at any time via the address in the imprint.",
        "The website or app remembers the request on your device (its id, addresses, moving window, booking), without contact details.",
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

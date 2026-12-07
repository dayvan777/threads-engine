import { DEFAULT_COEFFICIENTS as C, DEFAULT_RATES as R } from "@/domain/totals";
import { ESTIMATE_RULES as E } from "@/domain/estimate";
import { CATALOGUE } from "@/domain/catalogue";

/**
 * Copy of the public calculator pages (German only: they target German search queries).
 * Every number in the method texts comes from the same constants the calculators compute with.
 */
const n = (v: number, digits = 2) => new Intl.NumberFormat("de-DE", { maximumFractionDigits: digits }).format(v);
const boxM3 = CATALOGUE.find((e) => e.id === "box")!.volumeM3;
const boxKg = CATALOGUE.find((e) => e.id === "box")!.weightKg;

export type CalcSlug = "umzugskosten-rechner" | "umzug-kubikmeter-rechner" | "umzugskartons-berechnen";
export type Faq = { q: string; a: string };
export type CalcPage = {
  slug: CalcSlug;
  /** short name for links between the calculators */
  short: string;
  /** one line under the link from the other calculators */
  teaser: string;
  title: string;
  description: string;
  h1: string;
  lead: string;
  methodTitle: string;
  method: string[];
  faq: Faq[];
};

export const CTA = {
  title: "Genau statt geschätzt: Wohnung filmen",
  text: "Einmal mit dem Handy durch alle Räume. Movescan zählt jedes Möbelstück, rechnet die Kubikmeter aus und zeigt dir, was dein Umzug kostet. Kostenlos, ohne Anmeldung.",
  button: "Wohnung filmen",
};

export const CALC_NAV = { label: "Rechner", scan: "Wohnung scannen", more: "Weitere Rechner", faq: "Häufige Fragen" };

export const CALCULATORS: Record<CalcSlug, CalcPage> = {
  "umzugskosten-rechner": {
    slug: "umzugskosten-rechner",
    short: "Umzugskosten",
    teaser: "Preisspanne aus Wohnfläche, Etage und Strecke",
    title: "Umzugskosten-Rechner: Was kostet dein Umzug?",
    description:
      "Umzugskosten aus Wohnfläche oder Zimmern, Etage und Strecke schätzen: Kubikmeter, Helfer, Fahrzeug und Preisspanne, mit offengelegter Rechenmethode.",
    h1: "Umzugskosten-Rechner",
    lead: "Wohnfläche oder Zimmer, Etage und Strecke eingeben. Du siehst, wie viele Kubikmeter, Helfer und welches Fahrzeug ungefähr nötig sind und in welcher Spanne der Preis liegt.",
    methodTitle: "So rechnen wir",
    method: [
      `Umfang: ${n(E.m3PerM2.low)} bis ${n(E.m3PerM2.high)} m³ Umzugsgut je m² Wohnfläche, oder ${E.m3Base.low} bis ${E.m3Base.high} m³ für Küche, Bad und Flur plus ${E.m3PerRoom.low} bis ${E.m3PerRoom.high} m³ je Zimmer. Das sind unsere Annahmen, keine Messung: Eine Wohnung mit Schrankwand und vollen Bücherregalen liegt darüber, eine sparsam möblierte darunter.`,
      `Fahrzeug, Helfer und Stunden nach denselben Regeln wie nach einem Scan: bis ${C.vanMaxM3} m³ ein 3,5-t-Transporter, darüber ein 7,5-t-LKW mit ${C.truckCapacityM3} m³. ${n(C.personHoursPerM3)} Personenstunden je m³; ohne Aufzug kommen je Etage ${n(E.stairsPersonHoursPerM3PerFloor)} Personenstunden je m³ dazu. Die Fahrt zwischen den Wohnungen rechnen wir mit ${E.driveKmh} km/h.`,
      `Preis: Stunden × Helfer × ${R.helperHourLowEur} bis ${R.helperHourHighEur} € plus ${R.vehicleDayEur.van_3_5t.low} bis ${R.vehicleDayEur.van_3_5t.high} € für den Transporter bzw. ${R.vehicleDayEur.truck_7_5t.low} bis ${R.vehicleDayEur.truck_7_5t.high} € für den LKW. Nicht enthalten: Anfahrt vom Betriebshof, Halteverbot, Ab- und Aufbau, Kartons.`,
    ],
    faq: [
      {
        q: "Wie genau ist der Rechner?",
        a: "Er schätzt aus wenigen Angaben und zeigt deshalb eine Spanne. Wie viel in einer Wohnung steht, unterscheidet sich stark. Genauer wird es, wenn du die Wohnung filmst: Dann zählt Movescan jedes Möbelstück und rechnet mit dessen Größe.",
      },
      {
        q: "Was ist in der Preisspanne nicht enthalten?",
        a: "Die Anfahrt vom Betriebshof der Firma, Halteverbotszonen, Ab- und Aufbau von Möbeln sowie Kartons. Firmen rechnen diese Posten unterschiedlich ab. In einem Festpreis über Movescan steht jeder Posten einzeln.",
      },
      {
        q: "Warum spielt die Etage eine Rolle?",
        a: "Ohne Aufzug wird jedes Teil durchs Treppenhaus getragen. Das dauert länger, deshalb rechnen viele Firmen einen Zuschlag je Etage. Mit Aufzug rechnen wir keinen Zuschlag.",
      },
      {
        q: "Wie viele Helfer braucht ein Umzug?",
        a: `Bei uns: bis ${n(C.helperSteps[0]!.maxM3)} m³ einer, bis ${C.helperSteps[1]!.maxM3} m³ zwei, bis ${C.helperSteps[2]!.maxM3} m³ drei, darüber ${C.maxHelpers}. Firmen planen je nach Treppenhaus und Laufweg auch anders.`,
      },
      {
        q: "Was ist ein Festpreis?",
        a: "Ein Preis, der vor dem Umzug feststeht. Auf Movescan rechnen Umzugsfirmen ihn aus deiner gefilmten Möbelliste und ihren eigenen Tarifen; du siehst, woraus er sich zusammensetzt, bevor du buchst.",
      },
    ],
  },
  "umzug-kubikmeter-rechner": {
    slug: "umzug-kubikmeter-rechner",
    short: "Kubikmeter",
    teaser: "Möbel Raum für Raum zählen, Summe in m³",
    title: "Kubikmeter-Rechner für den Umzug: Möbel Raum für Raum",
    description:
      "Möbel Raum für Raum zählen und sofort sehen, wie viele Kubikmeter dein Umzug hat, welches Fahrzeug passt und wie viele Helfer nötig sind.",
    h1: "Kubikmeter-Rechner für den Umzug",
    lead: "Zähl deine Möbel Raum für Raum. Die Summe zeigt, wie viel Platz dein Umzugsgut im Wagen braucht, welches Fahrzeug passt und wie viele Helfer du ungefähr brauchst.",
    methodTitle: "So rechnen wir",
    method: [
      "Jedes Möbelstück hat eine typische Größe, etwa 1,6 m³ für ein 3-Sitzer-Sofa oder 2,2 m³ für einen dreitürigen Kleiderschrank. Es sind dieselben Werte, mit denen Movescan nach einem Scan rechnet. Dein Sofa kann größer oder kleiner sein; beim Scan wird jedes Teil einzeln geschätzt.",
      `Fahrzeug und Helfer: bis ${C.vanMaxM3} m³ ein 3,5-t-Transporter, darüber ein 7,5-t-LKW mit ${C.truckCapacityM3} m³. Die Preisspanne rechnet Stunden × Helfer × ${R.helperHourLowEur} bis ${R.helperHourHighEur} € plus Fahrzeug, ohne Anfahrt, Etagen und Strecke.`,
    ],
    faq: [
      {
        q: "Was bedeuten Kubikmeter beim Umzug?",
        a: "Den Raum, den deine Sachen im Umzugswagen einnehmen, in m³ (1 m × 1 m × 1 m). Umzugsfirmen planen damit Fahrzeug und Helfer, viele berechnen auch den Preis danach.",
      },
      {
        q: "Wie viele Kubikmeter passen in einen Transporter?",
        a: `Wir rechnen mit ${C.vanMaxM3} m³ für einen 3,5-t-Transporter und ${C.truckCapacityM3} m³ für einen 7,5-t-LKW. Die tatsächliche Ladefläche hängt vom Modell ab.`,
      },
      {
        q: "Muss ich Kartons mitzählen?",
        a: `Ja. Wir rechnen mit ${n(boxM3)} m³ je Umzugskarton, 50 Kartons sind also ${n(50 * boxM3)} m³. Wie viele Kartons du brauchst, schätzt der Kartonrechner.`,
      },
      {
        q: "Ein Möbelstück fehlt in der Liste. Was tun?",
        a: "Die Liste enthält die häufigsten Möbel. Ein fehlendes Teil zählst du über ein ähnlich großes. Wenn du die Wohnung filmst, erkennt Movescan auch, was hier nicht steht.",
      },
    ],
  },
  "umzugskartons-berechnen": {
    slug: "umzugskartons-berechnen",
    short: "Umzugskartons",
    teaser: "Kartonbedarf aus Zimmern und Personen",
    title: "Umzugskartons berechnen: Wie viele Kartons brauche ich?",
    description: `Kartonbedarf aus Zimmern und Personen berechnen, mit offener Faustregel: ${E.boxesPerRoom} Kartons je Zimmer plus ${E.boxesPerPerson} je Person. Dazu Volumen und Gewicht.`,
    h1: "Umzugskartons berechnen",
    lead: "Wie viele Kartons du brauchst, hängt vor allem davon ab, wie viele Zimmer die Wohnung hat und wie viele Menschen darin leben.",
    methodTitle: "Die Regel",
    method: [
      `${E.boxesPerRoom} Kartons je Zimmer plus ${E.boxesPerPerson} je Person. Das ist unsere Annahme: Pro Zimmer kommen Bücher, Deko und Kleinkram zusammen, pro Person Kleidung, Schuhe und Persönliches. Wer viele Bücher hat, braucht mehr kleine Kartons; wer sparsam lebt, weniger.`,
      `Für Volumen und Gewicht rechnen wir mit ${n(boxM3)} m³ und ${boxKg} kg je gepacktem Karton.`,
    ],
    faq: [
      {
        q: "Welche Kartons für was?",
        a: "Bücher, Geschirr und Akten in kleine Kartons, damit sie tragbar bleiben. Kleidung, Bettwäsche und Kissen in größere. Für Kleidung auf Bügeln gibt es Kleiderboxen.",
      },
      {
        q: "Bringt die Umzugsfirma Kartons mit?",
        a: "Viele Firmen verleihen oder verkaufen Kartons. In einem Festpreis über Movescan steht, wie viele Kartons inklusive sind und was zusätzliche kosten.",
      },
      {
        q: "Zählen die Kartons zu den Kubikmetern?",
        a: "Ja, sie brauchen Platz im Wagen wie jedes Möbelstück. Der Kubikmeter-Rechner addiert sie zu den Möbeln.",
      },
    ],
  },
};

export const CALC_ORDER: CalcSlug[] = ["umzugskosten-rechner", "umzug-kubikmeter-rechner", "umzugskartons-berechnen"];
export const calcPath = (slug: CalcSlug) => `/de/${slug}`;

/** Rooms of the Kubikmeter-Rechner: catalogue ids, most common first. */
export const VOLUME_ROOMS: { room: string; ids: string[] }[] = [
  { room: "Wohnzimmer", ids: ["sofa-3", "sofa-2", "sofa-corner", "armchair", "coffee-table", "shelf", "wall-unit", "sideboard", "tv-unit", "tv", "floor-lamp", "rug", "plant"] },
  { room: "Schlafzimmer", ids: ["bed-double", "bed-single", "mattress", "wardrobe-2", "wardrobe-3", "dresser", "bedside", "mirror"] },
  { room: "Küche", ids: ["fridge", "dishwasher", "stove", "microwave", "dining-table", "chair"] },
  { room: "Arbeits- und Kinderzimmer", ids: ["desk", "office-chair", "monitor", "computer", "cot", "bed-single", "shelf"] },
  { room: "Bad und Flur", ids: ["washer", "dryer", "shoe-cabinet", "vacuum", "ironing-board", "drying-rack"] },
  { room: "Keller und Balkon", ids: ["bike", "pram", "suitcase", "garden-set"] },
  { room: "Kartons", ids: ["box", "box-books", "box-wardrobe"] },
];

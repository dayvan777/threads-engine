import { computeTotals } from "@/domain/totals";
import { roadKm } from "@/domain/geo";
import type { Item } from "@/domain/inventory";
import { MemoryStore } from "@/server/store/memory";
import type { FirmRow, OfferStatus, RequestDetails, Store } from "@/server/store/types";
import { OFFER_VALID_MS, addDaysIso, firmQuote, toCents, todayIso } from "./common";
import { DEMO_FIRM_USER_ID } from "./defaults";

/**
 * Demo mode only (MOVESCAN_DEMO=1, memory store): the requests of the firm dashboard mock-up, so /firma renders
 * without Supabase. Seeded once per process; scans carry the slug prefix below so their example frames can be served.
 */
export const DEMO_SEED_SLUG = "demo-seed-";
/** Example room stills (the rendered flat of the app's demo), served from public/. */
export const DEMO_FRAME_URLS = [1, 3, 4, 6, 7, 9].map((n) => `/mk/demo/f${n}.webp`);

type Row = [room: string, name: string, cat: Item["category"], qty: number, v: number, w: number, flags?: string];
const FLAT: Row[] = [
  ["Schlafzimmer", "Kleiderschrank 3-türig", "storage", 1, 3.6, 95, "d"],
  ["Schlafzimmer", "Doppelbett 160 cm", "bed", 1, 2.4, 70, "d"],
  ["Schlafzimmer", "Nachttisch", "storage", 2, 0.2, 9, "u"],
  ["Schlafzimmer", "Karton Kleidung", "box", 12, 0.12, 12],
  ["Wohnzimmer", "Sofa 3-Sitzer", "seating", 1, 2.4, 55],
  ["Wohnzimmer", "Regal Kallax 4×4", "storage", 1, 1.3, 60],
  ["Wohnzimmer", "Fernseher 55″", "electronics", 1, 0.4, 18, "f"],
  ["Wohnzimmer", "Sessel", "seating", 1, 1.0, 25],
  ["Wohnzimmer", "Couchtisch", "table", 1, 0.5, 18],
  ["Wohnzimmer", "Teppich 2×3 m", "decor", 1, 0.3, 9],
  ["Wohnzimmer", "Karton Bücher", "box", 9, 0.08, 15],
  ["Küche", "Kühlschrank 180 cm", "appliance", 1, 1.1, 65],
  ["Küche", "Waschmaschine", "appliance", 1, 0.6, 70],
  ["Küche", "Esstisch", "table", 1, 1.2, 35, "d"],
  ["Küche", "Stuhl", "seating", 3, 0.3, 5],
  ["Küche", "Karton Geschirr", "box", 8, 0.1, 14, "f"],
  ["Arbeitszimmer", "Schreibtisch", "table", 1, 1.5, 40, "d"],
  ["Arbeitszimmer", "Bürostuhl", "seating", 1, 0.5, 15],
  ["Arbeitszimmer", "Stehlampe", "decor", 1, 0.2, 5, "u"],
  ["Arbeitszimmer", "Bücherregal", "storage", 1, 1.4, 45],
  ["Arbeitszimmer", "Aktenschrank", "storage", 1, 0.7, 40],
  ["Arbeitszimmer", "Monitor", "electronics", 2, 0.1, 6, "f"],
  ["Arbeitszimmer", "Karton Akten", "box", 6, 0.08, 14],
];

const items = (rooms: string[], boxFactor = 1): Item[] =>
  FLAT.filter(([room]) => rooms.includes(room)).map(([room, name, category, qty, volumeM3, weightKg, flags = ""], i) => ({
    id: `seed-${room}-${i}`, room, name, category, volumeM3, weightKg,
    qty: category === "box" ? Math.max(1, Math.round(qty * boxFactor)) : qty,
    fragile: flags.includes("f"), needsDisassembly: flags.includes("d"), ...(flags.includes("u") ? { uncertain: true } : {}),
  }));
const ALL = ["Schlafzimmer", "Wohnzimmer", "Küche", "Arbeitszimmer"];

type Spec = {
  ago: number; // minutes before now
  from: [street: string, plz: string, floor: number, elevator: boolean, permit?: boolean];
  to: [street: string, plz: string, floor: number, elevator: boolean, permit?: boolean];
  inDays: number; // move window starts this many days after today
  link?: boolean;
  rooms: string[];
  boxes?: number;
  /** status of Umzüge Nord's offer; "lost" = another firm was booked */
  ours: OfferStatus | "lost";
  /** an accepted offer whose booking Umzüge Nord has not confirmed yet */
  unconfirmed?: true;
  contact: [string, string];
};

const DAY = 24 * 60;
const SPECS: Spec[] = [
  { ago: 25, from: ["Weserstr. 34", "12047", 3, false, true], to: ["Florapromenade 9", "13187", 0, false, true], inDays: 8,
    rooms: ALL, ours: "draft", contact: ["Lena Hoffmann", "lena.hoffmann"] },
  { ago: 57, from: ["Müllerstr. 120", "13353", 1, false], to: ["Brandenburger Str. 20", "14467", 2, true], inDays: 27, link: true,
    rooms: ALL, boxes: 1.6, ours: "draft", contact: ["Jonas Weber", "j.weber"] },
  { ago: 102, from: ["Boxhagener Str. 50", "10245", 5, true], to: ["Frankfurter Allee 200", "10365", 2, true], inDays: 13,
    rooms: ["Wohnzimmer", "Küche"], ours: "draft", contact: ["Mira Schulz", "mira.schulz"] },
  { ago: DAY + 140, from: ["Turmstr. 30", "10551", 2, false], to: ["Carl-Schurz-Str. 10", "13597", 1, true], inDays: 15,
    rooms: ["Schlafzimmer", "Wohnzimmer", "Küche"], ours: "sent", contact: ["Paul Krüger", "paul.k"] },
  { ago: DAY + 410, from: ["Berliner Str. 80", "13507", 0, false], to: ["Heinsestr. 5", "13467", 1, false], inDays: 12, link: true,
    rooms: ALL, boxes: 1.2, ours: "accepted", unconfirmed: true, contact: ["Sofia Braun", "sofia.braun"] },
  { ago: 2 * DAY + 200, from: ["Hauptstr. 40", "10827", 4, false], to: ["Schloßstr. 1", "12163", 1, true], inDays: 11,
    rooms: ["Schlafzimmer", "Küche"], ours: "sent", contact: ["Tim Neumann", "tim.n"] },
  { ago: 2 * DAY + 330, from: ["Invalidenstr. 100", "10115", 3, true], to: ["Bahnhofstr. 10", "12555", 0, false], inDays: 6,
    rooms: ["Schlafzimmer", "Wohnzimmer", "Küche"], ours: "accepted", contact: ["Hanna Wolf", "hanna.wolf"] },
  { ago: 3 * DAY + 100, from: ["Bergmannstr. 20", "10961", 2, true], to: ["Tempelhofer Damm 100", "12099", 1, true], inDays: 5,
    rooms: ["Wohnzimmer", "Küche"], boxes: 0.5, ours: "lost", contact: ["Erik Lange", "erik.lange"] },
  { ago: 3 * DAY + 420, from: ["Residenzstr. 50", "13403", 2, false], to: ["Wollankstr. 30", "13189", 3, true], inDays: 9, link: true,
    rooms: ["Schlafzimmer", "Wohnzimmer", "Küche"], ours: "accepted", contact: ["Nora Fischer", "nora.f"] },
];
/** Link scans this month that did not (yet) become a request. */
const EXTRA_LINK_SCANS = 6;

const addr = ([street, plz, floor, elevator, permit = false]: Spec["from"]) => ({ street, plz, floor, elevator, parkingPermit: permit });

async function seed(store: MemoryStore, now: Date): Promise<void> {
  const firms = await store.listFirmsForMatching();
  const nord = firms.find((f) => f.ownerUserId === DEMO_FIRM_USER_ID);
  if (!nord) return;
  const others = firms.filter((f) => f.id !== nord.id);
  const today = todayIso(now);

  const newScan = async (n: number, firmId: string | null, list: Item[] | null) => {
    const s = await store.insertScan({
      shareSlug: `${DEMO_SEED_SLUG}${n}`, editTokenHash: "demo-seed", deviceId: "demo-seed", ipHash: "demo-seed", locale: "de",
      country: "DE", frameCount: DEMO_FRAME_URLS.length, firmId,
    });
    if (list) await store.updateScan(s.id, { status: "done", items: list, totals: computeTotals(list) });
    return s;
  };

  for (const [n, spec] of SPECS.entries()) {
    const list = items(spec.rooms, spec.boxes);
    const scan = await newScan(n, spec.link ? nord.id : null, list);
    const createdAt = new Date(+now - spec.ago * 60_000);
    const live = store.scans.get(scan.id)!;
    live.createdAt = createdAt;
    if (spec.ago > DAY) live.framesDeletedAt = new Date(+createdAt + DAY * 60_000);

    // only the firm-independent leg is stored, as createQuoteRequest does; each offer adds the firm's depot legs
    const details: RequestDetails = {
      from: addr(spec.from), to: addr(spec.to), depotToFromKm: 0, fromToKm: roadKm(spec.from[1], spec.to[1]) ?? 0, toToDepotKm: 0,
      wantsBoxes: false,
    };
    const earliest = addDaysIso(today, spec.inDays);
    const [name, mail] = spec.contact;
    const content = { items: list, totals: computeTotals(list) };
    const request = await store.insertQuoteRequest({
      scanId: scan.id, firmId: spec.link ? nord.id : null, details, inventory: content,
      moveWindow: { earliest, latest: addDaysIso(earliest, 5) },
      contact: { name, phone: `+49 30 5550 ${String(1200 + n * 7)}`, email: `${mail}@example.de` },
      consentText: "Demo", consentAt: createdAt,
    });
    store.quoteRequests.get(request.id)!.createdAt = createdAt;

    const offerFor = async (firm: FirmRow, status: OfferStatus) => {
      const quote = firmQuote(firm, content, details);
      if (!quote) return null;
      const sentAt = status === "draft" ? null : new Date(+createdAt + 4 * 60_000);
      return store.upsertOffer({
        requestId: request.id, firmId: firm.id, quote, totalCents: toCents(quote.totalEur), earliestDate: earliest, status, sentAt,
        validUntil: sentAt && new Date(+sentAt + OFFER_VALID_MS),
      });
    };

    const ours = await offerFor(nord, spec.ours === "lost" ? "declined" : spec.ours);
    if (!spec.link) {
      for (const [i, other] of others.entries()) {
        const status: OfferStatus = spec.ours === "lost" && i === 0 ? "accepted" : spec.ours === "accepted" || spec.ours === "lost" ? "declined" : "sent";
        const o = await offerFor(other, status);
        if (o && status === "accepted") await store.insertBooking({ offerId: o.id, moveDate: addDaysIso(earliest, 1), status: "confirmed" });
      }
    }
    if (ours && spec.ours === "accepted") {
      await store.insertBooking({ offerId: ours.id, moveDate: addDaysIso(earliest, 2), status: spec.unconfirmed ? "requested" : "confirmed" });
    }
    if (spec.ours === "accepted" || spec.ours === "lost") await store.updateQuoteRequest(request.id, { status: "booked" });
  }
  for (let i = 0; i < EXTRA_LINK_SCANS; i++) await newScan(SPECS.length + i, nord.id, null);
}

const g = globalThis as unknown as { __msDemoSeed?: WeakMap<Store, Promise<void>> };

/** Idempotent: seeds the demo requests once per store (memory store only), also across hot reloads and parallel requests. */
export function ensureDemoRequests(store: Store, now: Date): Promise<void> {
  if (!(store instanceof MemoryStore)) return Promise.resolve();
  const memo = (g.__msDemoSeed ??= new WeakMap());
  let p = memo.get(store);
  if (!p) {
    p = (async () => {
      if (!(await store.getScanBySlug(`${DEMO_SEED_SLUG}0`))) await seed(store, now);
    })();
    memo.set(store, p);
  }
  return p;
}

/** Example frames for seeded scans; real demo scans keep their uploads private and show none. */
export async function demoFrameUrls(store: Store, scanId: string): Promise<string[]> {
  const scan = await store.getScanById(scanId);
  return scan?.shareSlug.startsWith(DEMO_SEED_SLUG) ? DEMO_FRAME_URLS : [];
}

import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { newFirm, newRequest, QUOTE } from "../fixtures";

vi.mock("server-only", () => ({}));

type Call = { table: string; ops: [string, unknown[]][] };

/** Chainable, awaitable stand-in for a supabase query builder; resolves per table to the queued results. */
function fakeDb(results: Record<string, ({ data: unknown; error: { message: string; code?: string } | null })[]>) {
  const calls: Call[] = [];
  const db = {
    from(table: string) {
      const call: Call = { table, ops: [] };
      calls.push(call);
      const q: Record<string, unknown> = {};
      const result = () => results[table]?.shift() ?? { data: null, error: null };
      for (const m of ["select", "insert", "update", "upsert", "eq", "gte", "or", "in", "order", "limit"]) {
        q[m] = (...args: unknown[]) => { call.ops.push([m, args]); return q; };
      }
      q.single = () => Promise.resolve(result());
      q.maybeSingle = () => Promise.resolve(result());
      q.then = (res: (v: unknown) => unknown, rej: (e: unknown) => unknown) => Promise.resolve(result()).then(res, rej);
      return q;
    },
  } as unknown as SupabaseClient;
  return { db, calls };
}
const op = (c: Call | undefined, name: string) => c?.ops.find(([n]) => n === name)?.[1];

const dbFirm = {
  id: "f1", slug: "mueller", name: "Umzug Müller", legal_name: "Müller Umzüge GmbH", city: "Karlsruhe", depot_plz: "76131",
  service_radius_km: 50, tariff: newFirm().tariff, auto_send: true, owner_user_id: null,
  created_at: "2026-12-01T00:00:00Z", updated_at: "2026-12-02T00:00:00Z",
};

describe("SupabaseStore marketplace mapping", () => {
  it("maps firm rows to camelCase and inserts snake_case", async () => {
    const { SupabaseStore } = await import("@/server/store/supabase");
    const { db, calls } = fakeDb({ firms: [{ data: dbFirm, error: null }] });
    const f = await new SupabaseStore(db).insertFirm(newFirm({ slug: "mueller" }));
    expect(f).toMatchObject({ id: "f1", legalName: "Müller Umzüge GmbH", depotPlz: "76131", serviceRadiusKm: 50, autoSend: true, ownerUserId: null });
    expect(f.createdAt).toEqual(new Date("2026-12-01T00:00:00Z"));
    expect(f.updatedAt).toEqual(new Date("2026-12-02T00:00:00Z"));
    expect(op(calls[0], "insert")![0]).toMatchObject({
      slug: "mueller", legal_name: "Müller Umzüge GmbH", depot_plz: "76131", service_radius_km: 50, auto_send: true, owner_user_id: null,
    });
  });

  it("looks firms up by slug and owner, and returns null when missing", async () => {
    const { SupabaseStore } = await import("@/server/store/supabase");
    const { db, calls } = fakeDb({ firms: [{ data: dbFirm, error: null }, { data: null, error: null }] });
    const s = new SupabaseStore(db);
    expect((await s.getFirmBySlug("mueller"))!.slug).toBe("mueller");
    expect(op(calls[0], "eq")).toEqual(["slug", "mueller"]);
    expect(await s.getFirmByOwner("u1")).toBeNull();
    expect(op(calls[1], "eq")).toEqual(["owner_user_id", "u1"]);
  });

  it("patches a firm with snake_case columns only for given fields", async () => {
    const { SupabaseStore } = await import("@/server/store/supabase");
    const { db, calls } = fakeDb({});
    await new SupabaseStore(db).updateFirm("f1", { autoSend: false, serviceRadiusKm: 80 });
    expect(op(calls[0], "update")).toEqual([{ auto_send: false, service_radius_km: 80 }]);
    expect(op(calls[0], "eq")).toEqual(["id", "f1"]);
  });

  it("stores a quote request with consent and maps it back", async () => {
    const { SupabaseStore } = await import("@/server/store/supabase");
    const req = newRequest("s1");
    const row = {
      id: "r1", scan_id: "s1", firm_id: null, details: req.details, move_window: req.moveWindow, contact: req.contact,
      consent_text: req.consentText, consent_at: "2026-12-07T10:00:00Z", status: "open", created_at: "2026-12-07T10:00:01Z",
    };
    const { db, calls } = fakeDb({ quote_requests: [{ data: row, error: null }] });
    const r = await new SupabaseStore(db).insertQuoteRequest(req);
    expect(op(calls[0], "insert")![0]).toMatchObject({ scan_id: "s1", firm_id: null, move_window: req.moveWindow, consent_at: "2026-12-07T10:00:00.000Z" });
    expect(r).toMatchObject({ id: "r1", scanId: "s1", firmId: null, status: "open", consentText: req.consentText });
    expect(r.consentAt).toEqual(new Date("2026-12-07T10:00:00Z"));
  });

  it("lists a firm's requests via own link or offered, newest first", async () => {
    const { SupabaseStore } = await import("@/server/store/supabase");
    const { db, calls } = fakeDb({ offers: [{ data: [{ request_id: "r1" }, { request_id: "r2" }], error: null }], quote_requests: [{ data: [], error: null }] });
    await new SupabaseStore(db).listQuoteRequestsForFirm("f1", { status: "open" });
    expect(calls[0]?.table).toBe("offers");
    expect(op(calls[0], "eq")).toEqual(["firm_id", "f1"]);
    expect(op(calls[1], "or")).toEqual(["firm_id.eq.f1,id.in.(r1,r2)"]);
    expect(op(calls[1], "eq")).toEqual(["status", "open"]);
    expect(op(calls[1], "order")).toEqual(["created_at", { ascending: false }]);
  });

  it("updates the status of a quote request", async () => {
    const { SupabaseStore } = await import("@/server/store/supabase");
    const { db, calls } = fakeDb({ quote_requests: [{ data: null, error: null }] });
    await new SupabaseStore(db).updateQuoteRequest("r1", { status: "booked" });
    expect(op(calls[0], "update")).toEqual([{ status: "booked" }]);
    expect(op(calls[0], "eq")).toEqual(["id", "r1"]);
  });

  it("transitions a request with a conditional update and reports whether it changed", async () => {
    const { SupabaseStore } = await import("@/server/store/supabase");
    const { db, calls } = fakeDb({ quote_requests: [{ data: [{ id: "r1" }], error: null }, { data: [], error: null }] });
    const s = new SupabaseStore(db);
    expect(await s.transitionQuoteRequest("r1", "open", "booked")).toBe(true);
    expect(op(calls[0], "update")).toEqual([{ status: "booked" }]);
    expect(calls[0]!.ops.filter(([n]) => n === "eq").map(([, a]) => a)).toEqual([["id", "r1"], ["status", "open"]]);
    expect(await s.transitionQuoteRequest("r1", "open", "booked")).toBe(false);
  });

  it("updates an offer only for allowed statuses and reports whether it changed", async () => {
    const { SupabaseStore } = await import("@/server/store/supabase");
    const { db, calls } = fakeDb({ offers: [{ data: [{ id: "o1" }], error: null }, { data: [], error: null }] });
    const s = new SupabaseStore(db);
    expect(await s.updateOfferIfStatus("o1", ["draft", "sent"], { status: "declined" })).toBe(true);
    expect(op(calls[0], "update")).toEqual([{ status: "declined" }]);
    expect(op(calls[0], "eq")).toEqual(["id", "o1"]);
    expect(op(calls[0], "in")).toEqual(["status", ["draft", "sent"]]);
    expect(await s.updateOfferIfStatus("o1", ["draft"], { status: "sent" })).toBe(false);
  });

  it("lists the requests of a scan, newest first", async () => {
    const { SupabaseStore } = await import("@/server/store/supabase");
    const { db, calls } = fakeDb({ quote_requests: [{ data: [], error: null }] });
    await new SupabaseStore(db).listQuoteRequestsForScan("s1");
    expect(op(calls[0], "eq")).toEqual(["scan_id", "s1"]);
    expect(op(calls[0], "order")).toEqual(["created_at", { ascending: false }]);
  });

  it("lists by own link only when the firm has no offers", async () => {
    const { SupabaseStore } = await import("@/server/store/supabase");
    const { db, calls } = fakeDb({ offers: [{ data: [], error: null }], quote_requests: [{ data: [], error: null }] });
    await new SupabaseStore(db).listQuoteRequestsForFirm("f1");
    expect(op(calls[1], "or")).toEqual(["firm_id.eq.f1"]);
  });

  it("upserts an offer on (request_id, firm_id) and maps it back", async () => {
    const { SupabaseStore } = await import("@/server/store/supabase");
    const row = {
      id: "o1", request_id: "r1", firm_id: "f1", quote: QUOTE, total_cents: 40000, earliest_date: "2027-01-12", status: "sent",
      valid_until: "2027-01-01T00:00:00Z", created_at: "2026-12-07T10:00:00Z", sent_at: "2026-12-07T10:05:00Z",
    };
    const { db, calls } = fakeDb({ offers: [{ data: row, error: null }] });
    const o = await new SupabaseStore(db).upsertOffer({ requestId: "r1", firmId: "f1", quote: QUOTE, totalCents: 40000, status: "sent", earliestDate: "2027-01-12" });
    expect(op(calls[0], "upsert")).toEqual([
      expect.objectContaining({ request_id: "r1", firm_id: "f1", total_cents: 40000, status: "sent", earliest_date: "2027-01-12", valid_until: null, sent_at: null }),
      { onConflict: "request_id,firm_id" },
    ]);
    expect(o).toMatchObject({ id: "o1", requestId: "r1", totalCents: 40000, earliestDate: "2027-01-12", status: "sent" });
    expect(o.validUntil).toEqual(new Date("2027-01-01T00:00:00Z"));
    expect(o.sentAt).toEqual(new Date("2026-12-07T10:05:00Z"));
  });

  it("patches an offer with snake_case columns", async () => {
    const { SupabaseStore } = await import("@/server/store/supabase");
    const { db, calls } = fakeDb({});
    await new SupabaseStore(db).updateOffer("o1", { status: "sent", sentAt: new Date("2026-12-07T12:00:00Z"), totalCents: 41000 });
    expect(op(calls[0], "update")).toEqual([{ status: "sent", sent_at: "2026-12-07T12:00:00.000Z", total_cents: 41000 }]);
  });

  it("returns null when the offer already has a booking (unique violation)", async () => {
    const { SupabaseStore } = await import("@/server/store/supabase");
    const { db } = fakeDb({ bookings: [{ data: null, error: { message: "duplicate key", code: "23505" } }] });
    expect(await new SupabaseStore(db).insertBooking({ offerId: "o1", moveDate: "2027-01-12" })).toBeNull();
  });

  it("throws on other booking errors and maps a created booking", async () => {
    const { SupabaseStore } = await import("@/server/store/supabase");
    const bad = fakeDb({ bookings: [{ data: null, error: { message: "boom", code: "XX000" } }] });
    await expect(new SupabaseStore(bad.db).insertBooking({ offerId: "o1", moveDate: "2027-01-12" })).rejects.toThrow("boom");
    const ok = fakeDb({ bookings: [{ data: { id: "b1", offer_id: "o1", move_date: "2027-01-12", status: "requested", created_at: "2026-12-07T10:00:00Z" }, error: null }] });
    expect(await new SupabaseStore(ok.db).insertBooking({ offerId: "o1", moveDate: "2027-01-12" })).toEqual({
      id: "b1", offerId: "o1", moveDate: "2027-01-12", status: "requested", createdAt: new Date("2026-12-07T10:00:00Z"),
    });
    expect(op(ok.calls[0], "insert")![0]).toMatchObject({ offer_id: "o1", move_date: "2027-01-12", status: "requested" });
  });

  it("sends firm_id when inserting a scan from a firm link", async () => {
    const { SupabaseStore } = await import("@/server/store/supabase");
    const { newScan } = await import("../fixtures");
    const row = { id: "s1", share_slug: "x", edit_token_hash: "h", device_id: "d", ip_hash: "i", locale: "de", country: "DE", status: "created",
      fail_reason: null, frame_count: 3, frame_rooms: null, firm_id: "f1", items: null, totals: null, model: null, cost_usd: "0",
      notify_email: null, share_count: 0, created_at: "2026-12-07T10:00:00Z", frames_deleted_at: null };
    const { db, calls } = fakeDb({ scans: [{ data: row, error: null }] });
    const s = await new SupabaseStore(db).insertScan(newScan({ firmId: "f1" }));
    expect(op(calls[0], "insert")![0]).toMatchObject({ firm_id: "f1" });
    expect(s.firmId).toBe("f1");
  });

  it("counts link scans by firm_id since a date", async () => {
    const { SupabaseStore } = await import("@/server/store/supabase");
    const { db, calls } = fakeDb({ scans: [{ data: null, error: null, count: 9 } as never] });
    expect(await new SupabaseStore(db).countScansSince({ firmId: "f1" }, new Date("2026-12-01T00:00:00Z"))).toBe(9);
    expect(op(calls[0], "eq")).toEqual(["firm_id", "f1"]);
    expect(op(calls[0], "gte")).toEqual(["created_at", "2026-12-01T00:00:00.000Z"]);
  });
});

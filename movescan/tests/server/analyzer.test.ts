import { describe, expect, it, vi } from "vitest";
import { claudeAnalyzer, fakeAnalyzer, type ScanClient } from "@/server/ai/analyzer";

const usage = { input_tokens: 10_000, output_tokens: 2_000 };
const rawItem = {
  room: "Wohnzimmer", name: "Sofa", category: "seating", qty: 1,
  volumeM3: 1.5, weightKg: 50, fragile: false, needsDisassembly: false,
};

function stub(response: object) {
  const create = vi.fn(async (...args: unknown[]) => ({ model: "claude-opus-5-5", usage, ...response, _args: args.length }));
  const client = { beta: { messages: { create } } } as unknown as ScanClient;
  return { client, create };
}
const text = (o: unknown) => ({ stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(o) }] });
const frames = [1, 2, 3].map((i) => ({ mediaType: "image/jpeg" as const, base64: `f${i}` }));

describe("claudeAnalyzer", () => {
  it("sends N image blocks in order, then the text block, with the configured model", async () => {
    const { client, create } = stub(text({ items: [rawItem] }));
    await claudeAnalyzer(client, "claude-haiku-5-5").analyze(frames, "de");
    const p = create.mock.calls[0]![0] as { model: string; messages: { content: { type: string; source?: { data: string } }[] }[] };
    expect(p.model).toBe("claude-haiku-5-5");
    const c = p.messages[0]!.content;
    expect(c.map((b) => b.type)).toEqual(["image", "image", "image", "text"]);
    expect(c.slice(0, 3).map((b) => b.source!.data)).toEqual(["f1", "f2", "f3"]);
  });

  it("returns items with server ids and a positive cost", async () => {
    const { client } = stub(text({ items: [rawItem, { ...rawItem, name: "Tisch", category: "table" }] }));
    const r = await claudeAnalyzer(client, "claude-opus-5-5").analyze(frames, "de");
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.items).toHaveLength(2);
    expect(new Set(r.items.map((i) => i.id)).size).toBe(2);
    expect(r.costMicroUsd).toBeGreaterThan(0);
  });

  it("clamps out-of-range numbers instead of failing", async () => {
    const { client } = stub(text({ items: [{ ...rawItem, qty: 9999, volumeM3: 0, weightKg: 900 }] }));
    const r = await claudeAnalyzer(client, "claude-opus-5-5").analyze(frames, "en");
    expect(r.ok && r.items[0]).toMatchObject({ qty: 500, volumeM3: 0.01, weightKg: 500 });
  });

  it("refusal → refused with usage", async () => {
    const { client } = stub({ stop_reason: "refusal", content: [] });
    const r = await claudeAnalyzer(client, "claude-opus-5-5").analyze(frames, "de");
    expect(r).toMatchObject({ ok: false, reason: "refused" });
    expect(r.costMicroUsd).toBeGreaterThan(0);
  });

  it("empty items → no_items", async () => {
    const { client } = stub(text({ items: [] }));
    expect(await claudeAnalyzer(client, "claude-opus-5-5").analyze(frames, "de")).toMatchObject({ ok: false, reason: "no_items" });
  });

  it("unparseable or truncated output → invalid_output", async () => {
    const { client } = stub({ stop_reason: "max_tokens", content: [{ type: "text", text: '{"items":[{"room"' }] });
    expect(await claudeAnalyzer(client, "claude-opus-5-5").analyze(frames, "de")).toMatchObject({ ok: false, reason: "invalid_output" });
  });
});

describe("uncertain and room hints", () => {
  it("parses uncertain true and omits it otherwise", async () => {
    const { client } = stub(text({ items: [{ ...rawItem, uncertain: true }, rawItem, { ...rawItem, uncertain: false }] }));
    const r = await claudeAnalyzer(client, "claude-opus-5-5").analyze(frames, "de");
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.items[0]!.uncertain).toBe(true);
    expect(r.items[1]).not.toHaveProperty("uncertain");
    expect(r.items[2]).not.toHaveProperty("uncertain");
  });
  it("passes room hints into the user text", async () => {
    const { client, create } = stub(text({ items: [rawItem] }));
    await claudeAnalyzer(client, "claude-opus-5-5").analyze(frames, "de", [null, "Küche", null]);
    const p = create.mock.calls[0]![0] as { messages: { content: { type: string; text?: string }[] }[] };
    expect(p.messages[0]!.content.at(-1)!.text).toContain("Image 2 was filmed in: Küche (user-tagged).");
  });
});

describe("fakeAnalyzer", () => {
  it("returns the given result", async () => {
    const res = { ok: false as const, reason: "no_items" as const, model: "m", costMicroUsd: 1 };
    expect(await fakeAnalyzer(res).analyze(frames, "de")).toBe(res);
  });
});

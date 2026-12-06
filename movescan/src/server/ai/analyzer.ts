import "server-only";
import type Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { ITEM_CATEGORIES, MAX_ITEMS, type Item } from "@/domain/inventory";
import type { Locale } from "@/domain/funFacts";
import type { ScanModel } from "@/lib/config";
import { MODEL_PRICES_USD_PER_MTOK, type TokenUsage } from "@/server/guards/budget";
import { SCAN_SYSTEM_PROMPT, scanUserText } from "./prompt";

export type FrameInput = { mediaType: "image/jpeg"; base64: string };

export type AnalyzeResult =
  | { ok: true; items: Item[]; model: string; costMicroUsd: number }
  | { ok: false; reason: "refused" | "no_items" | "invalid_output"; model: string; costMicroUsd: number };

export interface Analyzer {
  analyze(frames: FrameInput[], locale: Locale, frameRooms?: (string | null)[]): Promise<AnalyzeResult>;
}

/** The slice of the SDK client the analyzer uses (keeps tests free of network stubs). */
export type ScanClient = Pick<Anthropic, "beta">;

/**
 * Loose schema for the model's output: bounds are applied afterwards by clamping,
 * so one slightly-off estimate never throws away a whole scan.
 */
const RawItem = z.object({
  room: z.string(),
  name: z.string(),
  category: z.enum(ITEM_CATEGORIES),
  qty: z.number(),
  volumeM3: z.number(),
  weightKg: z.number(),
  fragile: z.boolean(),
  needsDisassembly: z.boolean(),
  uncertain: z.boolean().optional(),
});
const ScanOutputSchema = z.object({ items: z.array(RawItem) });
type RawItem = z.infer<typeof RawItem>;

const clamp = (n: number, lo: number, hi: number) => (Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo);
const cut = (s: string, max: number, fallback: string) => s.trim().slice(0, max) || fallback;

function toItem(r: RawItem): Item {
  return {
    id: crypto.randomUUID(),
    room: cut(r.room, 40, "—"),
    name: cut(r.name, 60, "?"),
    category: r.category,
    qty: Math.round(clamp(r.qty, 1, 500)),
    volumeM3: Math.round(clamp(r.volumeM3, 0.01, 20) * 100) / 100,
    weightKg: Math.round(clamp(r.weightKg, 0.1, 500) * 10) / 10,
    fragile: r.fragile,
    needsDisassembly: r.needsDisassembly,
    ...(r.uncertain ? { uncertain: true } : {}),
  };
}

/** A fallback model may serve the request; price unknown models at the most expensive known tier. */
function priceFor(model: string) {
  return (
    MODEL_PRICES_USD_PER_MTOK[model as ScanModel] ?? { input: 5, output: 25, cacheRead: 0.5, cacheWrite: 6.25 }
  );
}
function cost(model: string, u: TokenUsage) {
  const p = priceFor(model);
  return Math.round(
    u.input_tokens * p.input +
      u.output_tokens * p.output +
      (u.cache_read_input_tokens ?? 0) * p.cacheRead +
      (u.cache_creation_input_tokens ?? 0) * p.cacheWrite,
  );
}

const OUTPUT_FORMAT = betaZodOutputFormat(ScanOutputSchema);

export function claudeAnalyzer(client: ScanClient, model: ScanModel): Analyzer {
  // Server-side refusal fallback where the model supports it (Haiku 5.5 has none).
  const fallback = model === "claude-haiku-5-5"
    ? {}
    : { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const };

  return {
    async analyze(frames, locale, frameRooms) {
      const content: Anthropic.Beta.BetaContentBlockParam[] = [
        ...frames.map((f) => ({
          type: "image" as const,
          source: { type: "base64" as const, media_type: f.mediaType, data: f.base64 },
        })),
        { type: "text" as const, text: scanUserText(locale, frames.length, frameRooms) },
      ];

      // `create` (not `parse`) so a schema mismatch still leaves us the usage to bill.
      const res = await client.beta.messages.create({
        model,
        max_tokens: 20_000,
        system: SCAN_SYSTEM_PROMPT,
        thinking: { type: "adaptive" },
        output_config: { effort: "medium", format: OUTPUT_FORMAT },
        messages: [{ role: "user", content }],
        ...fallback,
      });

      const served = res.model ?? model;
      const costMicroUsd = cost(served, res.usage);
      const fail = (reason: "refused" | "no_items" | "invalid_output") =>
        ({ ok: false, reason, model: served, costMicroUsd }) as const;

      if (res.stop_reason === "refusal") return fail("refused");

      const text = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
      let parsed: z.infer<typeof ScanOutputSchema>;
      try {
        const out = ScanOutputSchema.safeParse(JSON.parse(text));
        if (!out.success) return fail("invalid_output");
        parsed = out.data;
      } catch {
        return fail("invalid_output");
      }

      if (parsed.items.length === 0) return fail("no_items");
      return { ok: true, items: parsed.items.slice(0, MAX_ITEMS).map(toItem), model: served, costMicroUsd };
    },
  };
}

export function fakeAnalyzer(result: AnalyzeResult | ((frames: FrameInput[]) => AnalyzeResult)): Analyzer {
  return { analyze: async (frames) => (typeof result === "function" ? result(frames) : result) };
}

/**
 * Compare scan models on labelled cases. Spends real money — needs --yes.
 *   npm run eval -- --models claude-opus-5-5,claude-haiku-5-5 --cases eval/cases --yes
 * Each case: a folder of JPEG frames + truth.json { "itemCount": 41, "volumeM3": 18.4 }.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import { SCAN_MODELS, type ScanModel } from "../src/lib/config";
import { claudeAnalyzer, type FrameInput } from "../src/server/ai/analyzer";
import { formatTable, summarize, type CaseRun, type Truth } from "./eval-lib";

const arg = (name: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
};

async function main() {
  const models = (arg("models") ?? "claude-opus-5-5").split(",") as ScanModel[];
  const bad = models.filter((m) => !SCAN_MODELS.includes(m));
  if (bad.length) throw new Error(`unknown model(s): ${bad.join(", ")}`);
  const dir = arg("cases") ?? "eval/cases";
  const cases = readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => path.join(dir, d.name));
  if (!cases.length) throw new Error(`no cases in ${dir}`);
  if (!process.argv.includes("--yes")) {
    console.log(
      `Would run ${cases.length} case(s) × ${models.length} model(s) = ${cases.length * models.length} paid API calls. Add --yes to run.`,
    );
    return;
  }
  const client = new Anthropic();
  const runs: CaseRun[] = [];
  for (const c of cases) {
    const truth = JSON.parse(readFileSync(path.join(c, "truth.json"), "utf8")) as Truth;
    const frames: FrameInput[] = readdirSync(c)
      .filter((f) => /\.jpe?g$/i.test(f))
      .sort()
      .map((f) => ({ mediaType: "image/jpeg", base64: readFileSync(path.join(c, f)).toString("base64") }));
    for (const model of models) {
      const t0 = Date.now();
      const result = await claudeAnalyzer(client, model).analyze(frames, "de");
      runs.push({ model, caseId: path.basename(c), truth, result, ms: Date.now() - t0 });
      console.log(`${path.basename(c)} · ${model} · ${result.ok ? `${result.items.length} lines` : result.reason}`);
    }
  }
  console.log(`\n${formatTable(summarize(runs))}`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});

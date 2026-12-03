# MOVESCAN Stage 1 (AI Scan + Waitlist) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the standalone viral stage: a free, no-login AI apartment scan (video/photos → editable inventory, m³, weight, vehicle, helpers, hours, a German price guide) with a shareable result card, plus the German waitlist and the "become a provider" interest form, and a minimal admin.

**Architecture:** Next.js App Router app with locale-prefixed routes (`/de`, `/en`). The browser extracts frames and uploads them to a private Supabase Storage bucket through signed URLs. A server route then sends them to Claude (vision, structured output). Pure domain functions (totals, prices, fun facts) are shared by server and client. All DB access goes through a `Store` interface: Supabase in prod, in-memory in tests. Budget, rate limits and Turnstile guard every paid AI call.

**Tech Stack:** Next.js 15 (App Router) · TypeScript strict · Tailwind · shadcn/ui · Lucide · Zod · Supabase (Postgres, Auth, Storage) · `@anthropic-ai/sdk` · Cloudflare Turnstile · Resend · PostHog · Sentry · Vitest · Playwright · Vercel (+ Vercel Cron).

**Spec:** `docs/superpowers/specs/2026-12-02-ai-umzug-marketplace-design.md` (§4 and §10 stage 1 are what this plan builds; read §1–§4, §7, §9, §10).

## Global Constraints

- Code lives in a **new private repo** `movescan` (cloned to `/home/user/movescan`), not in `threads-engine`.
- UI languages DE + EN, auto-detected from `Accept-Language`, switchable; German is the default when unclear.
- Video never leaves the browser; only frames: ≤24 from video, ≤30 photos, longest side 1024 px, JPEG quality 0.7.
- Frames are deleted ≤24 h after scan creation.
- Default model `claude-opus-5-5`, switchable via `SCAN_MODEL` env (`claude-haiku-5-5` and `claude-sonnet-5-5` allowed). Before writing any Anthropic call, load the `claude-api` skill and follow its TypeScript structured-output and refusal-fallback guidance.
- Scan limits: 3 per device per 24 h, 20 per IP per 24 h (config). Global daily AI cap in EUR from `DAILY_AI_BUDGET_EUR` (default `50` until Vlad decides), `USD_PER_EUR` default `1.08`.
- Every AI result is labelled "Von KI erstellt — bitte prüfen" / "Created by AI — please check", and the user must be able to edit the inventory before seeing totals as final.
- Share pages show no addresses and no frames, only inventory and totals.
- Service-role Supabase key and Anthropic key are server-only (never imported from client components).
- Production build fails if Impressum fields (`LEGAL_*` env) are empty.
- Admin role is granted only by SQL insert into `admins`; there is no UI or API for it.
- Analytics (PostHog) loads only after cookie consent.

## Review Focus

1. **Undecodable video** (iPhone HEVC `.mov` in Android Chrome, corrupt file, 0-second clip) → user sees "Video konnte nicht gelesen werden" and a one-tap switch to photo mode, never a spinner forever. → test in Task 8.
2. **Double tap / network retry on "Analyze"** → exactly one Claude call and one spend record per scan. → test in Task 6.
3. **Model returns nothing usable** (dark/blurry frames, empty list, refusal) → scan ends `failed` with reason `no_items` or `refused`, spend is still recorded, and the user can retry or build the list manually. → test in Task 5 and Task 6.
4. **Shared IP** (CGNAT, dorm Wi-Fi): the 4th person on one IP is still allowed (device limit 3, IP limit 20). → test in Task 4.
5. **Absurd edits** (qty 10000, negative volume, 500 items): rejected by Zod bounds on the server, and totals are never `NaN`/`Infinity`. → test in Task 1 and Task 6.

---

## File Structure (repo `movescan`)

```
src/domain/inventory.ts        Zod schemas + types: Item, Inventory, Totals, PriceGuide, constants
src/domain/totals.ts           computeTotals(), priceGuideDE()
src/domain/frames.ts           frameTimestamps()
src/domain/funFacts.ts         funFacts()
src/lib/config.ts              serverConfig() — Zod-parsed env
src/lib/i18n/{de,en,index}.ts  dictionaries, detectLocale(), t()
src/server/store/types.ts      Store interface + row types
src/server/store/memory.ts     MemoryStore (tests)
src/server/store/supabase.ts   SupabaseStore (prod)
src/server/guards/turnstile.ts verifyTurnstile()
src/server/guards/quota.ts     checkScanQuota()
src/server/guards/budget.ts    costUsd(), reserveBudget(), settleBudget()
src/server/ai/prompt.ts        SCAN_SYSTEM_PROMPT
src/server/ai/analyzer.ts      Analyzer interface, claudeAnalyzer(), fakeAnalyzer()
src/server/scans/service.ts    createScan(), analyzeScan(), updateInventory(), setNotifyEmail(), recordShare()
src/server/email/resend.ts     sendResultEmail()
src/client/extractFrames.ts    extractVideoFrames(), resizeImages()
src/app/[locale]/...           pages (landing, scan, waitlist, providers, legal, admin)
src/app/s/[slug]/              public share page + opengraph-image.tsx
src/app/api/...                route handlers (thin: parse → service → JSON)
supabase/migrations/0001_stage1.sql
scripts/check-legal-env.ts, scripts/eval-scan.ts
tests/** (Vitest), e2e/** (Playwright)
```

---

### Task 0: Repo, scaffold and CI

**Files:**
- Create: the `movescan` repo with Next.js scaffold, `tsconfig.json` (`"strict": true`, `"noUncheckedIndexedAccess": true`), `vitest.config.ts`, `playwright.config.ts`, `.env.example`, `.github/workflows/ci.yml`, `README.md`, `src/lib/config.ts`
- Test: `tests/lib/config.test.ts`

**Interfaces:**
- Produces: `serverConfig(): ServerConfig`, parsed once from `process.env` with Zod. Fields: `supabaseUrl, supabaseServiceKey, anthropicApiKey, scanModel ('claude-opus-5-5'|'claude-sonnet-5-5'|'claude-haiku-5-5'), dailyAiBudgetEur (number, default 50), usdPerEur (default 1.08), scansPerDevice (default 3), scansPerIp (default 20), turnstileSecret, ipHashSalt, cronSecret, resendApiKey?, appUrl`.

- [ ] **Step 1:** Create the private repo (`gh api user/repos -f name=movescan -F private=true`), attach it with `add_repo`, and clone it to `/home/user/movescan`. **Only after Vlad confirms.**
- [ ] **Step 2:** Scaffold with `create-next-app` (TypeScript, Tailwind, App Router, `src/`, ESLint), then `shadcn init`. Add `zod`, `vitest`, `@playwright/test`. Use the pre-installed Chromium per the environment note, and pass `--trace off` to Playwright.
- [ ] **Step 3: Write failing tests** `tests/lib/config.test.ts`:
  - `serverConfig` with only the required vars set returns `scanModel === 'claude-opus-5-5'`, `dailyAiBudgetEur === 50`, `scansPerDevice === 3`, `scansPerIp === 20`;
  - with `SCAN_MODEL=gpt-4` it throws.
- [ ] **Step 4:** Run `npx vitest run tests/lib/config.test.ts`. Expected: FAIL (module missing).
- [ ] **Step 5:** Implement `src/lib/config.ts`. Document every variable in `.env.example` and in the README's "Environment" table.
- [ ] **Step 6:** Run the test. Expected: PASS.
- [ ] **Step 7:** CI workflow runs `npm run lint && npx tsc --noEmit && npx vitest run && npm run build` on push. Run that chain locally. Expected: all green.
- [ ] **Step 8:** Commit `chore: scaffold movescan`.

### Task 1: Inventory schema, totals and German price guide

**Files:**
- Create: `src/domain/inventory.ts`, `src/domain/totals.ts`
- Test: `tests/domain/totals.test.ts`

**Interfaces:**
- Produces:
  - `ItemSchema`: `{ id: string; room: string (1–40 chars); name: string (1–60); category: ItemCategory; qty: int 1–500; volumeM3: number 0.01–20 (per unit); weightKg: number 0.1–500 (per unit); fragile: boolean; needsDisassembly: boolean }`
  - `ITEM_CATEGORIES = ['furniture','appliance','box','bed','table','seating','storage','electronics','decor','sports','other'] as const`
  - `InventorySchema = z.array(ItemSchema).max(300)`
  - `type Vehicle = 'car' | 'van_3_5t' | 'truck_7_5t'`
  - `Totals = { itemCount: number; volumeM3: number; weightKg: number; boxes: number; vehicle: Vehicle; vehicleCount: number; helpers: number; crewHours: number }`
  - `PriceGuide = { lowEur: number; highEur: number; excludesTravel: true }`
  - `computeTotals(items: Item[], c?: TotalsCoefficients): Totals`
  - `priceGuideDE(t: Totals, r?: PriceRates): PriceGuide`
  - `DEFAULT_COEFFICIENTS` and `DEFAULT_RATES` (all values below, exported so config can override them).

Rules (starting coefficients from the spec's "builder decides"; keep them in the constants):
- `volumeM3 = Σ qty·volumeM3`, rounded to 0.1. `weightKg = Σ qty·weightKg`, rounded to 1. `boxes = Σ qty` where `category === 'box'`. `itemCount = Σ qty`.
- Vehicle by volume:
  - ≤ 1.5 → `car`;
  - ≤ 16 → `van_3_5t`;
  - otherwise `truck_7_5t` with `vehicleCount = ceil(volume/38)`.
  - `vehicleCount` is 1 for the other two.
- Helpers by volume: ≤ 1.5 → 1; ≤ 10 → 2; ≤ 25 → 3; otherwise 4.
- Crew hours: `personHours = volume·0.8 + (number of units with weightKg > 60)·0.25`, then `crewHours = max(1, ceilToHalf(personHours / helpers))`.
- Price guide: `low = crewHours·helpers·35 + vehicleDay.low·vehicleCount`, `high = crewHours·helpers·55 + vehicleDay.high·vehicleCount`. Vehicle-day rates: car 0/0, van 60/120, truck 150/250. Round to the nearest 10 €.

- [ ] **Step 1: Write failing tests:**
  - `computeTotals([sofa(1×1.5 m³, 50 kg), wardrobe(1×1.8 m³, 80 kg), box(20×0.06 m³, 12 kg)])` equals `{ itemCount: 22, volumeM3: 4.5, weightKg: 370, boxes: 20, vehicle: 'van_3_5t', vehicleCount: 1, helpers: 2, crewHours: 2 }`.
  - `priceGuideDE` of that result equals `{ lowEur: 200, highEur: 340, excludesTravel: true }`.
  - `computeTotals([])` → all zeros, `vehicle: 'car'`, `helpers: 1`, `crewHours: 1`.
  - 50 m³ → `truck_7_5t`, `vehicleCount: 2`, `helpers: 4`.
  - `InventorySchema.safeParse` rejects `qty: 10000`, `qty: 0`, `volumeM3: -1` and 301 items.
  - For 300 items at max values, every field of `computeTotals` is `Number.isFinite`.
- [ ] **Step 2:** Run `npx vitest run tests/domain/totals.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement both files.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(domain): inventory totals and DE price guide`.

### Task 2: Frame timestamps and fun facts

**Files:**
- Create: `src/domain/frames.ts`, `src/domain/funFacts.ts`
- Test: `tests/domain/frames.test.ts`, `tests/domain/funFacts.test.ts`

**Interfaces:**
- Produces:
  - `frameTimestamps(durationSec: number, opts?: { intervalSec?: number /*2*/; max?: number /*24*/ }): number[]`. Here `n = min(max, max(1, floor(duration/interval)))` and the timestamps are the centres of n equal segments. Returns `[]` for duration ≤ 0 or non-finite.
  - `funFacts(items: Item[], totals: Totals, locale: Locale): string[]`. Returns at most 2 facts, in this priority:
    1. heaviest single item ("Schwerstes Stück: Kleiderschrank, 80 kg");
    2. van fill share when `vehicle === 'van_3_5t'`, as `round(volume/16·100)` %;
    3. total weight of category `box`.
  - `type Locale = 'de' | 'en'` (defined here, re-exported by i18n).

- [ ] **Step 1: Write failing tests:**
  - `frameTimestamps(10)` → `[1,3,5,7,9]`;
  - `frameTimestamps(90)` has length 24, first `1.875`, last `88.125`;
  - `frameTimestamps(1)` → `[0.5]`;
  - `frameTimestamps(0)`, `frameTimestamps(NaN)` → `[]`.
  - With the Task 1 fixture, `funFacts(items, totals, 'de')[0]` contains `Kleiderschrank` and `80 kg`, and `[1]` contains `28 %` (4.5/16).
  - `funFacts([], …)` → `[]`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(domain): frame sampling and fun facts`.

### Task 3: Database schema and Store

**Files:**
- Create: `supabase/migrations/0001_stage1.sql`, `src/server/store/types.ts`, `src/server/store/memory.ts`, `src/server/store/supabase.ts`
- Test: `tests/server/store.contract.test.ts` (runs against `MemoryStore`; also against Postgres when `TEST_DATABASE_URL` is set), `supabase/tests/rls.sql`

**Interfaces:**
- Produces:
  - Tables:
    - `scans(id uuid pk, share_slug text unique, edit_token_hash text, device_id text, ip_hash text, locale text, country text null, status text check in ('created','analyzing','done','failed','queued'), fail_reason text null, frame_count int, items jsonb, totals jsonb, model text, notify_email text null, share_count int default 0, created_at, updated_at, frames_deleted_at timestamptz null)`
    - `ai_spend(day date pk, usd numeric not null default 0, reserved_usd numeric not null default 0)`
    - `waitlist(id, email, country, plz null, move_month text null, locale, created_at, unique(email,country))`
    - `provider_interest(id, kind text check in ('helper','driver','company'), name, email, phone, plz, vehicle text null, created_at, unique(email))`
    - `admins(user_id uuid pk references auth.users)`
  - Indexes on `scans(device_id, created_at)`, `scans(ip_hash, created_at)`, `scans(status)`.
  - **RLS enabled on every table, no policies for `anon`/`authenticated`** (only the service role reads and writes in stage 1).
  - SQL function `reserve_ai_budget(p_day date, p_amount numeric, p_cap numeric) returns boolean`: a single atomic `UPDATE … SET reserved_usd = reserved_usd + p_amount WHERE usd + reserved_usd + p_amount <= p_cap` (after an upsert of the day row).
  - SQL function `claim_scan_for_analysis(p_id uuid) returns boolean`: `UPDATE scans SET status='analyzing' WHERE id=p_id AND status IN ('created','failed','queued')`.
  - `Store` interface: `insertScan`, `getScanById`, `getScanBySlug`, `claimScanForAnalysis(id): Promise<boolean>`, `updateScan(id, patch)`, `countScansSince({deviceId?|ipHash?}, since)`, `reserveBudget(day, usd, capUsd): Promise<boolean>`, `settleBudget(day, reservedUsd, actualUsd)`, `spendBetween(from, to)`, `insertWaitlist`, `insertProviderInterest`, `listScansForCleanup(before)`, `listQueuedScans(limit)`, `isAdmin(userId)`, `adminStats(range)`.

- [ ] **Step 1: Write the failing contract tests:**
  - `claimScanForAnalysis` returns `true` once and `false` on the second call;
  - `reserveBudget('2026-12-03', 0.2, 0.5)` succeeds twice and fails the third time;
  - `settleBudget` replaces reserved with actual;
  - `countScansSince` counts only rows after `since`;
  - a duplicate waitlist `(email,country)` resolves without throwing (upsert).
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Write the migration, then the two stores (`SupabaseStore` calls the two SQL functions via `rpc`).
- [ ] **Step 4:** Run the contract tests on `MemoryStore`. Expected: PASS.
  - If Docker/Supabase CLI is unavailable, install Postgres 16 locally, create a stub `auth.users` table, apply the migration, set `TEST_DATABASE_URL`, and run again. Expected: PASS.
  - Run `supabase/tests/rls.sql`. It asserts `relrowsecurity = true` for every table in `public`. Expected: no rows reported.
- [ ] **Step 5:** Commit `feat(db): stage-1 schema, RLS and store`.

### Task 4: Guards — Turnstile, quota, budget

**Files:**
- Create: `src/server/guards/turnstile.ts`, `src/server/guards/quota.ts`, `src/server/guards/budget.ts`
- Test: `tests/server/guards.test.ts`

**Interfaces:**
- Consumes: `Store`, `serverConfig()`.
- Produces:
  - `verifyTurnstile(token: string, ip: string, fetchImpl?: typeof fetch): Promise<boolean>`. POSTs to `https://challenges.cloudflare.com/turnstile/v0/siteverify`.
  - `checkScanQuota(store, { deviceId, ipHash }, now: Date, limits: { perDevice: number; perIp: number }): Promise<{ ok: true } | { ok: false; reason: 'device_limit' | 'ip_limit' }>`. Window: last 24 h.
  - `MODEL_PRICES_USD_PER_MTOK = { 'claude-opus-5-5': [4, 20], 'claude-sonnet-5-5': [2, 10], 'claude-haiku-5-5': [0.10, 0.50] }`
  - `costUsd(model, usage: { input_tokens: number; output_tokens: number; cache_read_input_tokens?: number | null; cache_creation_input_tokens?: number | null }): number`
  - `SCAN_RESERVE_USD = { 'claude-opus-5-5': 0.40, 'claude-sonnet-5-5': 0.20, 'claude-haiku-5-5': 0.02 }`
  - `reserveBudget(store, model, now): Promise<{ ok: boolean; reservedUsd: number; day: string }>`. Cap = `dailyAiBudgetEur · usdPerEur`; day = UTC date.
  - `settleBudget(store, day, reservedUsd, actualUsd)`.
  - Money is handled as integer micro-USD inside `MemoryStore` and the guards, and as `numeric` in Postgres. This keeps the cap comparison free of float drift.

- [ ] **Step 1: Write failing tests:**
  - **Review Focus 4:** 3 scans from device A on IP X; device B on IP X → `ok: true`. The 4th scan from device A → `device_limit`. 20 scans on IP X from different devices, then the 21st → `ip_limit`.
  - `costUsd('claude-opus-5-5', {input_tokens: 20000, output_tokens: 5000})` ≈ `0.18`.
  - With cap 50 € ≈ 54 USD and the Opus reserve of 0.40: the 135th reserve of the day succeeds and the 136th fails.
  - `verifyTurnstile` returns `false` when the mocked fetch returns `{success:false}` and when the fetch throws.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(guards): turnstile, scan quota, AI budget`.

### Task 5: Claude analyzer

**Files:**
- Create: `src/server/ai/prompt.ts`, `src/server/ai/analyzer.ts`
- Test: `tests/server/analyzer.test.ts`

**Interfaces:**
- Consumes: `ItemSchema` (Task 1), `costUsd` (Task 4).
- Produces:
  - `type FrameInput = { mediaType: 'image/jpeg'; base64: string }`
  - `type AnalyzeResult = { ok: true; items: Item[]; model: string; usage: Usage; costUsd: number } | { ok: false; reason: 'refused' | 'no_items' | 'invalid_output'; model: string; usage: Usage; costUsd: number }`
  - `interface Analyzer { analyze(frames: FrameInput[], locale: Locale): Promise<AnalyzeResult> }`
  - `claudeAnalyzer(client: Anthropic, model: ScanModel): Analyzer`
  - `fakeAnalyzer(result: AnalyzeResult | ((frames) => AnalyzeResult)): Analyzer`

Approach:
- **Load the `claude-api` skill first.** Then one request: all frames as base64 `image` blocks, in order, followed by a text block. Use `client.messages.parse` with `output_config: { format: zodOutputFormat(ScanOutputSchema) }`, where `ScanOutputSchema = { items: ItemSchema without id, max 300 }`.
- Set `output_config.effort: 'medium'` and the refusal fallbacks as the skill prescribes for the chosen model. Check `stop_reason === 'refusal'` before reading output.
- Assign `id`s server-side (`crypto.randomUUID()`). Item `name` and `room` are in the user's locale.
- `SCAN_SYSTEM_PROMPT` must instruct the model to:
  - list every movable item once across overlapping sequential frames (dedupe);
  - estimate per-unit volume and weight from typical German furniture sizes;
  - convert visible loose contents of shelves and cabinets into `box` items at 0.06 m³ / 12 kg each;
  - ignore people, documents and screens' contents;
  - set `needsDisassembly` for wardrobes, beds over 140 cm and wall units.
- An empty `items` list → `no_items`. A null `parsed_output` → `invalid_output`. Every branch returns real `usage` and `costUsd`.

- [ ] **Step 1: Write failing tests**, using a stub client object that mimics `messages.parse`:
  - the request contains N image blocks in order, then the text block, and the model equals the configured one;
  - a parsed result with 2 items → `ok: true`, items have ids, `costUsd > 0`;
  - **Review Focus 3:** `stop_reason: 'refusal'` → `{ok:false, reason:'refused'}` with usage; empty items → `no_items`; `parsed_output: null` → `invalid_output`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(ai): claude vision analyzer`.

### Task 6: Scan service and API routes

**Files:**
- Create: `src/server/scans/service.ts`, and the routes:
  - `src/app/api/scans/route.ts` (POST create)
  - `src/app/api/scans/[id]/analyze/route.ts` (POST)
  - `src/app/api/scans/[id]/route.ts` (GET own scan, PATCH inventory / notify email)
  - `src/app/api/scans/[id]/share/route.ts` (POST)
- Test: `tests/server/scanService.test.ts`

**Interfaces:**
- Consumes: Tasks 1, 3, 4, 5. Supabase Storage bucket `scan-frames` (private).
- Produces (all take `deps: { store, analyzer, storage, config, now }`):
  - `createScan(deps, { turnstileToken, deviceId, ip, locale, country, frameCount (1–30) })` → `{ scanId, shareSlug, editToken, uploadUrls: string[] }` or an error `'captcha' | 'device_limit' | 'ip_limit'`.
    - `shareSlug`: 10 chars, url-safe random. `editToken`: 32-byte random; only its SHA-256 is stored.
    - Upload paths: `{scanId}/{i}.jpg`.
  - `analyzeScan(deps, { scanId, editToken })` → `{ status: 'done', items, totals, priceGuide? }` | `{ status: 'queued' }` | `{ status: 'failed', reason }`.
    - Order: verify token → `claimScanForAnalysis` (false → return the current state, **no AI call**) → `reserveBudget` (false → status `queued`) → load frames → `analyzer.analyze` → `settleBudget` with the actual cost → persist.
    - `priceGuide` is present only when `country === 'DE'`.
  - `updateInventory(deps, { scanId, editToken, items })`: Zod-validates, recomputes totals server-side, persists.
  - `setNotifyEmail(deps, { scanId, editToken, email })`
  - `recordShare(deps, { scanId })`: increments `share_count`.
  - `getPublicScan(store, slug)`: returns only `{ items, totals, priceGuide?, locale, createdAt }`.
- Routes are thin: Zod-parse the body, read the `msd` device cookie (set it if missing, httpOnly, 1 year), compute `ipHash = sha256(ip + ipHashSalt)`, call the service, map errors to `400/401/403/409/429`. Set `export const maxDuration = 300` on analyze.

- [ ] **Step 1: Write failing tests** with `MemoryStore`, `fakeAnalyzer` and a fake storage:
  - the happy path returns `done` with totals equal to `computeTotals(items)`;
  - **Review Focus 2:** two concurrent `analyzeScan` calls → the analyzer is called once and `ai_spend.usd` increases once;
  - budget exhausted → `queued` and the analyzer is not called;
  - a wrong edit token → `401`-mapped error;
  - **Review Focus 3:** analyzer `no_items` → scan `failed`/`no_items`, spend recorded, and a retry is possible (claim succeeds from `failed`);
  - **Review Focus 5:** `updateInventory` with `qty: 10000` is rejected and the stored items are unchanged;
  - `getPublicScan` output has no `device_id`, `ip_hash`, `notify_email` or `edit_token_hash` keys.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement the service, then the routes.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(scans): scan service and API`.

### Task 7: i18n, design tokens, landing page

**Files:**
- Create: `src/lib/i18n/{de,en,index}.ts`, `src/middleware.ts`, `src/app/[locale]/layout.tsx`, `src/app/[locale]/page.tsx`, `src/app/globals.css` (tokens)
- Test: `tests/lib/i18n.test.ts`

**Interfaces:**
- Produces:
  - `detectLocale(acceptLanguage: string | null, cookie?: string): Locale`. The cookie wins, `de*` → `de`, `en*` → `en`, otherwise `de`.
  - `getDictionary(locale)`: typed so `en` must have exactly the keys of `de`.
  - Middleware redirects `/` to `/{locale}`. The layout header has a DE/EN switch that sets the `locale` cookie and swaps the path prefix.
  - Tokens: navy `#101C2D`, lime `#A3E635`, bg `#F8FAFC`, text `#172033`, muted `#64748B`.

- [ ] **Step 1: Write failing tests:**
  - `detectLocale('en-US,en;q=0.9')` → `en`
  - `detectLocale('fr-FR')` → `de`
  - `detectLocale('de', 'en')` → `en`
  - type check: the build fails if `en` misses a key (covered by `tsc`)
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. The landing page has:
  - one primary CTA: "Wohnung scannen — kostenlos" / "Scan your place — free";
  - a 3-step "how it works";
  - a short trust line (no video stored, AI-generated, editable);
  - footer links to Impressum and Datenschutz.
  - Before building UI, invoke `vectorlab-ux-skills:page-patterns` and `vectorlab-ux-skills:anti-slop`.
- [ ] **Step 4:** Run the tests and `npm run build`. Expected: PASS.
- [ ] **Step 5:** Commit `feat(ui): i18n and landing`.

### Task 8: Scan flow UI (consent → capture → upload → analyze → edit → result)

**Files:**
- Create: `src/client/extractFrames.ts`, `src/app/[locale]/scan/page.tsx`, and components under `src/app/[locale]/scan/_components/` (one per step: `Consent`, `Capture`, `Uploading`, `Analyzing`, `InventoryEditor`, `Result`, `QueuedEmailForm`)
- Test: `tests/client/extractFrames.test.ts` (jsdom with stubbed video/canvas), `e2e/scan.spec.ts`

**Interfaces:**
- Consumes: `frameTimestamps`, `computeTotals`, `priceGuideDE`, `funFacts`, and the Task 6 API.
- Produces:
  - `extractVideoFrames(file: File, opts?): Promise<Blob[]>`. Throws `VideoDecodeError` when metadata never loads within 8 s, the duration is 0, or a seek fails.
  - `resizeImages(files: File[], maxSide = 1024, quality = 0.7): Promise<Blob[]>` (≤30).
  - The client keeps `{scanId, editToken}` in `localStorage`, wrapped in try/catch so a missing storage only loses resume.

Flow details:
- The consent screen must be checked before capture. It says: AI analyses frames, the video is not stored, don't film people or documents.
- Capture: `<input type="file" accept="video/*" capture="environment">`, with a "use photos instead" link (`accept="image/*" multiple`).
- A country selector (default from locale: `de` → Germany) sits next to the result CTA.
- The editor recomputes totals live with the shared domain functions. On save it PATCHes, and the server's totals are authoritative.
- Result: totals, the price guide (DE only, labelled "Richtwert, ohne Anfahrt"), fun facts, a share button (`navigator.share`, falling back to copy link) that calls the `/share` API. CTA:
  - DE: "Umzugshelfer in deiner Nähe finden" → waitlist with the scan id;
  - non-DE: "Notify me when you launch in my country".
- On `queued`, show `QueuedEmailForm`. On `failed`, show "Retry" and "Add items manually" (opens the editor empty).

- [ ] **Step 1: Write failing tests:**
  - **Review Focus 1:** `extractVideoFrames` with a video stub whose `loadedmetadata` never fires rejects with `VideoDecodeError` within the timeout (fake timers), and with duration 0 rejects too.
  - With duration 10 it seeks to `[1,3,5,7,9]` and returns 5 blobs.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement `extractFrames.ts`.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Build the UI steps. Invoke `vectorlab-ux-skills:forms`, `:loaders`, `:errors`, `:empty-states` and `:viewports` before writing the components.
- [ ] **Step 6:** Write `e2e/scan.spec.ts`. Run the app with `ANALYZER=fake` (an env flag honoured only when `NODE_ENV !== 'production'`; it swaps in `fakeAnalyzer` with a fixed 3-item result) and a test Turnstile key. The test:
  - uploads 3 fixture JPEGs in photo mode;
  - expects the result to show `4.5 m³` and `200–340 €`;
  - edits a qty and expects the totals to change;
  - **Review Focus 1:** uploads a corrupt `.mov` and expects the "Video konnte nicht gelesen werden" text and a visible photo-mode button.
- [ ] **Step 7:** Run `npx playwright test e2e/scan.spec.ts --trace off` at a 390×844 viewport. Expected: PASS.
- [ ] **Step 8:** Commit `feat(ui): scan flow`.

### Task 9: Public share page and OG image

**Files:**
- Create: `src/app/s/[slug]/page.tsx`, `src/app/s/[slug]/opengraph-image.tsx`
- Test: `e2e/share.spec.ts`

**Interfaces:**
- Consumes: `getPublicScan`, `funFacts`.

- [ ] **Step 1: Write the failing e2e test:**
  - `/s/{slug}` of a done scan shows the volume and the item count;
  - its `og:image` responds `200 image/png`;
  - the page HTML does not contain the device id or any frame URL;
  - an unknown slug → 404.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
  - The page shows a read-only inventory, the totals, fun facts and a CTA "Scan your own place".
  - The OG image (1200×630, `next/og`) shows the big volume number, the item count and 1 fun fact.
  - Set `noindex` on share pages.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(share): public result page and OG card`.

### Task 10: Waitlist and provider-interest forms

**Files:**
- Create: `src/app/api/waitlist/route.ts`, `src/app/api/provider-interest/route.ts`, `src/app/[locale]/waitlist/page.tsx`, `src/app/[locale]/providers/page.tsx`, `src/domain/forms.ts`
- Test: `tests/domain/forms.test.ts`, extend `e2e/scan.spec.ts`

**Interfaces:**
- Produces:
  - `WaitlistSchema`: `email`, `country` (ISO-2), `plz` (required and `^\d{5}$` when country is `DE`), `moveMonth` (`YYYY-MM`, optional), `locale`, `consent: true`, `scanId?`.
  - `ProviderInterestSchema`: `kind`, `name`, `email`, `phone` (E.164-ish, `^\+?[0-9 ]{7,20}$`), `plz` (`^\d{5}$`), `vehicle` (required when kind ≠ `helper`: `'car'|'van_3_5t'|'truck_7_5t'|'truck_over_7_5t'`), `consent: true`.
  - Both endpoints are Turnstile-protected and idempotent on duplicates (always 200 with the same message).

- [ ] **Step 1: Write failing schema tests:**
  - DE without PLZ → error on `plz`; AT without PLZ → ok;
  - driver without vehicle → error; helper without vehicle → ok;
  - `consent: false` → error.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement the schemas, routes and pages. The providers page explains what's coming (own prices, free choice of jobs, Gewerbe + insurance will be required) and the form. Use blur-first validation per `vectorlab-ux-skills:forms`.
- [ ] **Step 4:** Run the unit tests and the extended e2e test (submit the waitlist from the DE result page). Expected: PASS.
- [ ] **Step 5:** Commit `feat(waitlist): customer waitlist and provider interest`.

### Task 11: Cron jobs — frame cleanup and queued scans

**Files:**
- Create: `src/server/scans/jobs.ts`, `src/app/api/cron/cleanup/route.ts`, `src/app/api/cron/process-queue/route.ts`, `src/server/email/resend.ts`, `vercel.json` (crons)
- Test: `tests/server/jobs.test.ts`

**Interfaces:**
- Produces:
  - `cleanupFrames(deps, now)`: deletes the storage objects of scans with `created_at < now − 24h` and `frames_deleted_at IS NULL`, then sets `frames_deleted_at`. Those still `queued` become `failed`/`frames_expired`, and their `notify_email` gets a "please scan again" email.
  - `processQueue(deps, now, limit = 50)`: runs `analyzeScan` on queued scans (oldest first) while the budget allows, then emails the `notify_email` the `/s/{slug}` link plus an edit link `/{locale}/scan?resume={id}` (the edit token stays in the original device's localStorage).
  - `sendResultEmail(to, locale, kind: 'ready' | 'expired', url)`: German and English templates. A no-op that logs a warning when `RESEND_API_KEY` is missing.
  - Both cron routes require `Authorization: Bearer ${CRON_SECRET}` (otherwise 401). `vercel.json` schedules cleanup hourly at `:17` and process-queue daily at `00:23 UTC`.

- [ ] **Step 1: Write failing tests:**
  - a 25 h old done scan → frames deleted and flag set; a 23 h old one is untouched;
  - a 25 h old queued scan → `failed`/`frames_expired` and one `expired` email;
  - `processQueue` with budget for 2 of 3 queued scans → 2 done + 2 `ready` emails, 1 still queued;
  - a cron route without the bearer → 401.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(jobs): frame cleanup and queued scan processing`.

### Task 12: Admin dashboard

**Files:**
- Create: `src/app/[locale]/admin/page.tsx`, `src/app/[locale]/admin/login/page.tsx`, `src/server/admin/auth.ts`
- Test: `tests/server/adminAuth.test.ts`, `e2e/admin.spec.ts`

**Interfaces:**
- Consumes: `Store.isAdmin`, `Store.adminStats`.
- Produces:
  - `requireAdmin(request): Promise<{ userId } | never>`: reads the Supabase Auth session via `@supabase/ssr` and calls `isAdmin`; anyone else gets 404, not 403.
  - `adminStats({from,to})` returns:
    - scans created/done/failed/queued;
    - share rate (`scans with share_count>0 / done`);
    - DE scans → waitlist conversion;
    - AI spend by day (USD and EUR);
    - waitlist by country and by PLZ prefix (first 2 digits);
    - provider interest by PLZ prefix × kind.

- [ ] **Step 1: Write failing tests:**
  - a non-admin session gets 404;
  - no session redirects to login;
  - `adminStats` on seeded MemoryStore data returns the exact counts (seed: 5 done, 2 shared, 1 failed, 1 queued; spend 1.20 USD → share rate 0.4).
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
  - Login is a magic link.
  - The page is one dashboard (`vectorlab-ux-skills:page-patterns` → dashboard): KPI row, a spend-by-day chart (load `dataviz` first), and two tables (demand by PLZ, supply by PLZ).
  - The README documents the SQL for adding an admin.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat(admin): stage-1 dashboard`.

### Task 13: Legal pages, consent, analytics, error tracking

**Files:**
- Create: `src/app/[locale]/impressum/page.tsx`, `src/app/[locale]/datenschutz/page.tsx`, `src/components/ConsentBanner.tsx`, `src/lib/analytics.ts`, `scripts/check-legal-env.ts`; add Sentry config files per `@sentry/nextjs` setup
- Test: `tests/scripts/checkLegalEnv.test.ts`

**Interfaces:**
- Produces:
  - `checkLegalEnv(env): string[]` lists the missing `LEGAL_NAME, LEGAL_STREET, LEGAL_ZIP_CITY, LEGAL_EMAIL, LEGAL_PHONE`.
  - The `prebuild` script exits 1 when `VERCEL_ENV === 'production'` and the list is non-empty.
  - `track(event: 'scan_started'|'scan_completed'|'scan_failed'|'share_clicked'|'waitlist_joined'|'provider_interest', props?)`: a no-op until consent is given.

- [ ] **Step 1: Write failing tests:**
  - `checkLegalEnv({})` lists all 5;
  - with all 5 set → `[]`;
  - `track` before consent does not call PostHog (mock).
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
  - The Datenschutz page (DE + EN) names every processor and purpose: Supabase, Anthropic (frames, 24 h deletion), Cloudflare Turnstile, Vercel, PostHog (consent), Sentry, Resend. It marks the text "Entwurf — vor Livegang rechtlich prüfen" until `LEGAL_REVIEWED=true`.
  - Wire Sentry with `sendDefaultPii: false`.
- [ ] **Step 4:** Run the tests. Then run `VERCEL_ENV=production npm run build` without `LEGAL_*`. Expected: exit 1 with the list of missing fields.
- [ ] **Step 5:** Commit `feat(legal): impressum, privacy, consent, analytics`.

### Task 14: Model eval script, README and deploy

**Files:**
- Create: `scripts/eval-scan.ts`, `eval/README.md`; update `README.md`

**Interfaces:**
- Consumes: `claudeAnalyzer`, `computeTotals`.
- Produces:
  - `npx tsx scripts/eval-scan.ts --models claude-opus-5-5,claude-haiku-5-5 --cases eval/cases`. Each case is a folder of JPEG frames plus `truth.json` `{ itemCount, volumeM3 }`.
  - It prints a table per model: mean abs error of item count, mean abs % error of volume, mean cost per scan, p50 latency.
  - It refuses to run without `--yes`, because it spends real money.

- [ ] **Step 1:** Implement the script, with a dry-run unit test: `--dry` with a fake analyzer prints the table for 2 cases with the correct MAE (fixture: truth 10/5.0, predicted 12/4.0 → item MAE 2, volume error 20 %).
- [ ] **Step 2:** Run the test. Expected: PASS.
- [ ] **Step 3:** Write the README: setup, env table, Supabase project creation and migration apply, the `scan-frames` bucket (private), admin SQL, Turnstile keys, Vercel deploy + cron, the iOS/Android capture limitations, the eval procedure.
- [ ] **Step 4:** Run the full gate: `npm run lint && npx tsc --noEmit && npx vitest run && npx playwright test --trace off && npm run build`. Expected: all pass. Report the real output.
- [ ] **Step 5:** Commit `docs: eval script, README, deploy guide` and push.
- [ ] **Step 6 (needs Vlad's accounts):** Create the Supabase project, Vercel project, Turnstile keys and Anthropic key. Then deploy a preview and run the scan on a real phone video. This is blocked until the credentials exist; report exactly which ones are missing.

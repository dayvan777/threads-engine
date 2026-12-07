# Movescan — stage 1

Free AI moving scan: film your home → editable inventory, m³, weight, vehicle, helpers, hours, a German price guide and a shareable result card. Plus the German customer waitlist, the "become a partner" form and a small admin dashboard.

Spec: `../docs/superpowers/specs/2026-12-02-ai-umzug-marketplace-design.md` · Plan: `../docs/superpowers/plans/2026-12-03-movescan-stage1-scan.md`

## Run it locally in 30 seconds (no accounts needed)

```bash
npm install
MOVESCAN_DEMO=1 DEFAULT_COUNTRY=DE npm run dev
# open http://localhost:3000
```

Demo mode keeps everything in memory, skips Turnstile, and returns a fixed 40-item inventory instead of calling the AI. It refuses to start when `VERCEL_ENV=production`.

## Checks

```bash
npm run lint && npm run typecheck && npm test   # unit tests (Vitest)
npm run e2e                                     # Playwright, starts its own demo server on :3100
VERCEL_ENV=production npm run build             # fails until the LEGAL_* fields are set
```

## Environment

| Variable | Required | What |
|---|---|---|
| `NEXT_PUBLIC_APP_URL` | yes | Public base URL, e.g. `https://movescan.de`. Required for Production: the sitemap and the firms' customer links (`/f/{slug}`) are built from it, and the production build fails without it |
| `NEXT_PUBLIC_SUPABASE_URL` | yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | yes | Supabase anon key (admin magic-link login only) |
| `SUPABASE_SERVICE_ROLE_KEY` | yes | Server-only. All data access goes through it |
| `ANTHROPIC_API_KEY` | yes | Server-only |
| `SCAN_MODEL` | no | `claude-opus-5-5` (default), `claude-sonnet-5-5`, `claude-haiku-5-5` — pick with `npm run eval` |
| `DAILY_AI_BUDGET_EUR` | no | Global daily AI cap, default `50`. Over the cap, scans queue and are emailed later |
| `USD_PER_EUR` | no | Default `1.08` |
| `SCANS_PER_DEVICE` / `SCANS_PER_IP` | no | Per 24 h, default `3` / `20` |
| `TURNSTILE_SECRET_KEY` / `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | yes | Cloudflare Turnstile |
| `IP_HASH_SALT` | yes | Long random string; IPs are stored only as salted hashes |
| `CRON_SECRET` | yes | Vercel sends it as `Authorization: Bearer …` to the cron routes |
| `RESEND_API_KEY` / `EMAIL_FROM` | no | Without a key, emails are skipped with a warning |
| `NEXT_PUBLIC_POSTHOG_KEY` / `NEXT_PUBLIC_POSTHOG_HOST` | no | Loaded only after cookie consent; host defaults to EU |
| `SENTRY_DSN` / `NEXT_PUBLIC_SENTRY_DSN` | no | Error tracking, no personal data collected |
| `LEGAL_NAME`, `LEGAL_STREET`, `LEGAL_ZIP_CITY`, `LEGAL_EMAIL`, `LEGAL_PHONE` | prod | Impressum. Production build fails if any is empty |
| `LEGAL_VAT_ID` | no | Shown in the Impressum when set |
| `LEGAL_REVIEWED` | no | `true` removes the "draft" note on the privacy page once a lawyer has checked it |
| `DEFAULT_COUNTRY` | no | Country when no geo header is present (local dev) |

## Supabase

1. Create a project in an **EU region** (Frankfurt).
2. SQL editor → run the migrations in order: `supabase/migrations/0001_stage1.sql`, `0002_frame_rooms.sql`, `0003_marketplace.sql`. 0001 creates the tables (RLS on, no policies: only the service role reaches data), the atomic functions and the private `scan-frames` bucket; 0002 adds the frame rooms; 0003 adds the marketplace (firms, quote requests, offers, bookings, the `book_offer` and `redact_quote_request` functions). If an earlier draft of 0003 already ran, run 0003 again: it adds the approval, cancellation-terms, inventory-snapshot and redaction columns (existing requests get the scan's current inventory as their snapshot; existing firms start unapproved).
3. Check RLS: `supabase/tests/rls.sql` must return zero rows.
4. Auth → URL configuration: add `https://<your-domain>/api/auth/callback` to the redirect allow-list, including the firm and admin targets `https://<your-domain>/api/auth/callback?next=/de/firma`, `…?next=/en/firma`, `…?next=/de/admin` and `…?next=/en/admin` (or a wildcard such as `https://<your-domain>/api/auth/callback**`).
5. Auth → Providers → Email: keep **sign-ups enabled**. Firms sign in with a magic link that creates their account on first use (`shouldCreateUser: true`); with sign-ups off, firm login fails. Admin login never creates users.
6. Auth → SMTP: Supabase's built-in mail sender is heavily rate-limited (a few emails per hour per project) and meant for testing. Set up your own SMTP before firms sign up, or magic links will be throttled.
7. Make yourself admin (there is deliberately no UI for this). Sign in once at `/de/admin/login` with a user you created in Auth → Users, then:

```sql
insert into admins (user_id) select id from auth.users where email = 'you@example.com';
```

## Turnstile

Cloudflare dashboard → Turnstile → add the site (managed mode) → put the keys into `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`.

## Deploy (Vercel)

Checklist before promoting a deployment of the marketplace:

- [ ] Migrations 0002 and 0003 have run in the Supabase SQL editor **before** the new code goes live. The code writes `firm_id` on every scan; without 0003, every scan fails, not only the marketplace.
- [ ] Supabase Auth: sign-ups enabled, the callback URLs with `?next=/{de,en}/firma` on the redirect allow-list, own SMTP configured (see Supabase above).
- [ ] `NEXT_PUBLIC_APP_URL` set for Production.
- [ ] New firms are approved by an admin on `/de/admin` ("Firms waiting for approval") before they receive requests or their customer link works.

1. Import the repo, framework Next.js, set the env vars above for Production and Preview.
2. `vercel.json` schedules `/api/cron/cleanup` hourly at :17 (deletes frames after 24 h) and `/api/cron/process-queue` daily at 00:23 UTC (analyses queued scans once the new day's budget is free). Set `CRON_SECRET`.
3. The analyze route sets `maxDuration = 300`; keep Fluid Compute on.

## Capture limitations worth knowing

- The video never leaves the phone: the browser seeks through it and grabs ≤24 frames. This needs the browser to decode the file. iPhone HEVC `.mov` files often fail on Android Chrome and some desktop browsers — the app then says so and offers photo mode (≤30 photos). It never spins forever: metadata or a seek that takes over 8 s counts as a failure.
- iOS Safari opens the camera via `capture="environment"`; choosing an existing video from the library works too.
- Screens, documents and people are excluded by the prompt; the consent screen asks users not to film them.

## Choosing the model

See `eval/README.md`. Label 10–20 real homes, run Opus vs Haiku, and pick the cheapest model whose volume error you can live with.

# Festpreis marketplace — plan

Owner-approved direction (2026-12-07): a user scans the flat and gets up to 3 binding fixed prices (Festpreise) from moving firms
within minutes, then books with one tap. Firms set tariffs once and get a free scan link for their own customers.
Approved screens: `scratchpad/v4/out/board-marketplace.jpg` — A (iOS offers), B (iOS booking sheet), C (web firm dashboard).
HTML sources: `scratchpad/v4/screens/7-angebote.html`, `8-buchen.html`, `9-firma.html` (copy them into the workspace for implementers).

## Global constraints
- Owner rule (2026-12-07): prototype first, NO new external integrations (no Stripe, no payment, no email notifications, no new third-party APIs). Use only what is already connected (Supabase, Vercel). Notifications are in-app status only.
- Owner rule: images and illustrations (objects, vans, firm visuals, page artwork) only from image-generation services (Figma generate_image / Higgsfield), stored as files — never drawn in code (no SVG/CSS illustrations). Code is for layout only; system icons stay SF Symbols / existing icon set.
- Design: movescan/CLAUDE.md binding (Funnel Display/Sans, no uppercase letter-spaced labels, no glass cards, no blobs).
  Match the approved screens; simplify A's density (one primary button style, max one emphasised action per card).
- No star ratings, review counts, awards, user counts, "EU servers" claims, or invented social proof anywhere.
- No promise that Movescan holds money ("verwahrt") until payments are set up and checked — booking is without online payment for now.
- DSGVO: the user explicitly consents before a quote request shares addresses/contact with firms; consent text + timestamp stored.
  Firms see full addresses and contact only for requests sent to them.
- Money in integer cents internally; display € gross incl. MwSt.
- Every new server path validated with zod; 400 on invalid input; firm endpoints require a firm session.
- Tests: vitest, TDD for domain and server; store contract tests for memory + supabase shapes.
- Commits end with the session trailer; push only to `claude/wonderful-fermat-2dxyk3`.

## Tasks

### MK-1 Festpreis engine — done (9cb4083)

### MK-2 Engine v2 + distance
- `quote.ts`: floors become `floorSurchargePerM3Eur` (per m³ per floor without elevator, per address; qty = floors, unit = rate × m³).
  Distance = depot→from + from→to + to→depot km; `includedKm` default 0; label key stays `distance`.
- Extras model: tariff `includes: { montage: boolean; boxes: number; parking: boolean }`; included extras cost 0 and are listed as included.
  Quote returns `included: ("montage"|"boxes"|"parking")[]` and `extras` (optional add-ons with price) so A can show chips.
- `src/domain/geo.ts`: German PLZ → centroid lookup (bundled data from an npm package with an open licence, or a compact JSON
  generated from one; record licence in the file header) and `roadKm(a, b)` = haversine × 1.25 rounded up. Unknown PLZ → null.
- Tests for all of it.

### MK-3 Data model + store
Migration `0003_marketplace.sql` + store interface (memory + supabase) + contract tests:
- `firms` (id, slug unique, name, legal_name, city, depot_plz, service_radius_km, tariff jsonb, auto_send bool default true,
  owner_user_id → auth.users, created_at)
- `quote_requests` (id, scan_id → scans, firm_id nullable = came via firm link, details jsonb (MoveDetails + from/to PLZ + street),
  move_window jsonb (earliest, latest dates), contact jsonb (name, phone, email), consent_text, consent_at, status, created_at)
- `offers` (id, request_id, firm_id, quote jsonb, total_cents, earliest_date, status: draft|sent|accepted|declined|expired,
  valid_until, created_at, sent_at)
- `bookings` (id, offer_id unique, date, status: requested|confirmed|cancelled, created_at)
RLS: no public access; server uses service role. Indexes on foreign keys and status.

### MK-4 Firm auth + API + matching
- Firm login with Supabase Auth email magic link (reuse admin auth pattern), onboarding: name, PLZ, radius, tariff.
- Firm API: get/update tariff, list requests (own-link + matched marketplace), request detail (scan inventory + frames signed URLs),
  adjust and send offer, decline.
- Public API: `POST /api/scans/{id}/quote-requests` (details, window, contact, consent) → matching: firms whose depot is within
  `service_radius_km` of from-PLZ, up to 3 by lowest auto-quote (own-link requests go only to that firm); auto_send firms create
  `sent` offers immediately, others `draft`. `GET /api/quote-requests/{id}/offers` (by unguessable request id), `POST /api/offers/{id}/book`.
- No emails in the prototype: firms see new requests in the dashboard (badge count); the user sees offers by polling the request.

### MK-5 Firm dashboard (web, screen C)
`/[locale]/firma` login + onboarding, Anfragen inbox (filters Alle/Neu/Gesendet/Gebucht), request detail with frames, inventory by room,
unsicher items, auto Festpreis, Anpassen + Angebot senden; Tarife editor with live sample; Kundenlink + QR; `/f/{slug}` landing that starts a
scan tagged with the firm.

### MK-6 Consumer flow (web + iOS, screens A + B)
Result screen CTA "Festpreise anfragen" → sheet with addresses (street, PLZ, floor, elevator, Halteverbot), move window, contact, consent →
waiting state ("Firmen rechnen …", honest: shows count received) → offers (A) → booking sheet (B, no online payment, cancellation terms from
firm, "Verbindlich buchen") → booked state in Mein Umzug. iOS uses the V4 native components; web mirrors.

### MK-7 Firm-facing landing + SEO
`/[locale]/fuer-umzugsfirmen` ("Kein Besichtigungstermin mehr"), and SEO pages for umzugskosten rechner / kubikmeter umzug / umzugskartons berechnen
using the real engine.

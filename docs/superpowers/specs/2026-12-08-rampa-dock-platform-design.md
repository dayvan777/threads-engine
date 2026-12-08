# RAMPA — dock slot & inbound orchestration prototype (design)

## Intent
A clickable, logic-driven prototype of a next-generation dock appointment platform for **large European DCs**
(30–100 doors, hundreds of trucks/day), positioned against Cargoclix / Transporeon. Goal: show big shippers
and retailers a product that is clearly better in UX and in logistics logic, to open pilot conversations.

## Why (research summary)
- Cargoclix: carrier pays €0.50/booking with no choice of system; separate registration per site; rigid
  windows (no edit/cancel after deadline → hotline); no channel between booking and arrival; slot length
  from pallet count only; dated UI (cut/paste rebooking, QR only since Oct 2026); closed API docs.
- Market gaps (no vendor documents them): unloading-duration prediction from ASN content; hourly labour plan
  from booked volume; plan-vs-actual analytics by supplier / load attribute; waiting-time (Standgeld)
  compliance engine with per-country rules; ETA re-slotting that respects doors + labour; EPAL exchange
  inside the visit flow.

## Goals
1. Control tower: live door timeline (36 doors, simulated day), statuses, KPIs, Standgeld exposure.
2. Delay scenario: inject "truck late +N min" → engine re-slots (swap/next fit) and recomputes labour.
3. Booking flow (supplier/carrier): ASN-like cargo input → predicted unload duration with explanation and
   confidence band → ranked slot suggestions (door fit + labour). Free for carriers, one account.
4. Driver screen (phone frame, no app): 7 languages, ETA, "I'm late" self-rebook, gate QR, door guidance,
   EPAL receipt, documents checklist.
5. Labour plan: hourly forklift/unloader demand vs shift by zone, shortage warnings, slot throttling.
6. Analytics: supplier & carrier scorecards, slow-receipt causes, waiting-time log with per-country fee rules.

## Non-goals
Real backend, auth, persistence beyond localStorage conveniences, real telematics/EDI, real ANPR.

## Anti-goals
Empty "lorem" screens; numbers that don't add up; copying Cargoclix's look or name.

## Constraints
- UI languages: **EN / DE** toggle (user's choice). Driver screen: EN, DE, PL, RO, UK, RU, TR.
- Sample data is clearly marked as sample. No invented customer testimonials.
- Must work at 400 px, 720 px and desktop; light + dark.

## Approaches
- **A. Single self-contained web app (HTML/CSS/JS), logic in browser, published as private artifact and
  kept in repo `rampa/`** — chosen: fastest to iterate, real logic, shareable link.
- B. Full-stack (Lovable/Supabase) — slower, costs credits, premature before pitch feedback.
- C. Figma mockups — looks good, no logic; fails the "real logistics logic" goal.

## Core logic (builder notes)
- Unload duration = dock on/off + Σ per-pallet time (single-SKU vs mixed, ASN/SSCC vs none) + floor-loaded
  cartons / crew rate + temperature check + ADR document check + EPAL exchange, × supplier history factor;
  band ±(10–25 %) by data quality.
- Door fit score: temperature zone match (hard), ADR (hard), equipment (side-load), distance to storage zone,
  door load balance.
- Labour: each active unload consumes crew by type per minute; hourly demand vs shift capacity.
- Re-slot: delayed truck → find earliest compatible door gap ≥ predicted duration after new ETA; if a later
  truck is already in yard, swap; report minutes saved / waiting avoided.
- Standgeld: per-country rule table (DE reasonable after agreed time, IT 90 min free then €100/h, ES 60 min,
  PT 120 min max) applied to arrival-on-time trucks waiting beyond threshold.

## Left to the builder
Visual language, exact sample dataset, component layout.

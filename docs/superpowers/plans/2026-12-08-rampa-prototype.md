# RAMPA Prototype Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A clickable, logic-driven dock-slot platform prototype for large EU DCs (control tower, booking, driver, labour, analytics).

**Architecture:** Pure logistics engine in `rampa/engine.js` (UMD: works in browser and in `node --test`), i18n tables in `rampa/i18n.js`, UI in `rampa/index.html` + `rampa/app.js` + `rampa/styles.css`. The UI only renders engine output; every number on screen comes from the engine. Published as a private multi-file artifact.

**Tech Stack:** Vanilla HTML/CSS/JS, no build step. Tests: Node built-in `node:test`. Visual check: pre-installed Playwright/Chromium.

**Spec:** `docs/superpowers/specs/2026-12-08-rampa-dock-platform-design.md`

## Global Constraints
- UI language toggle EN / DE; driver screen languages EN, DE, PL, RO, UK, RU, TR.
- 36 doors, simulated day ~450 trucks; sample data marked once as sample.
- Works at 400 px, 720 px, 1280 px; light, dark and no-theme; no horizontal page scroll.
- No Cargoclix name/look; no invented testimonials.
- Engine deterministic for a given seed.

## Review Focus
- Booking cargo with 0 pallets / only floor-loaded cartons → duration still ≥ dock on/off minimum, no NaN.
- Frozen or ADR cargo → never suggested to an incompatible door.
- Delay pushing a truck past last door closing → "no slot today" result, not a crash; suggest next-day first slot.
- Re-slot must never create overlapping bookings on one door.
- Switching language mid-flow keeps the current screen and form values.

---

### Task 1: Duration model
**Files:** Create `rampa/engine.js`, Test `rampa/engine.test.js`
**Interfaces — Produces:** `predictDuration(cargo, supplier) -> {minutes, low, high, parts:[{key, minutes}]}`; `cargo = {pallets, mixedPallets, cartons, asn:boolean, temp:'ambient'|'chilled'|'frozen', adr:boolean, epal:number}`; `supplier = {factor, dataQuality:0..1}`.
- [ ] Tests: 26 single-SKU pallets with ASN ≈ 11–20 min total incl. dock on/off; same without ASN is longer; 0 pallets + 0 cartons → minutes ≥ 8 and finite; floor-loaded 1 200 cartons ≥ 60 min; `low < minutes < high`; parts sum to minutes (±1).
- [ ] Implement. Constants: dock on/off 8 min; per pallet 0.45 min with ASN single-SKU, 1.3 min mixed, +0.9 min/pallet without ASN; cartons at 18/min per crew of 2; temp check chilled 4 / frozen 6; ADR docs 10; EPAL 0.25 min/pallet + 4 min; band ±(10 + 15·(1−dataQuality)) %.
- [ ] `node --test rampa/` passes; commit.

### Task 2: Doors, fit, day generator
**Produces:** `DOORS` (36: zones ambient 1–20, chilled 21–28, frozen 29–34, ADR 35–36; side-load on 5,6), `doorFit(door, cargo) -> {ok, score, reasons[]}`, `generateDay(seed) -> {bookings[], suppliers[], carriers[]}`; booking `{id, door, start, end, eta, arrived, status, cargo, supplierId, carrierId, country, plate, driverLang}` with minutes-from-midnight times.
- [ ] Tests: frozen cargo on ambient door → ok false; ADR only on 35–36; same seed ⇒ identical day; no overlaps per door; 420–480 bookings; all within 05:00–22:00.
- [ ] Implement with seeded LCG `s = s*16807 % 2147483647`; commit.

### Task 3: Labour, Standgeld, re-slot, slot suggestions
**Produces:** `labourPlan(bookings, shifts) -> [{hour, zone, need, have}]`; `waitingCost(booking, now) -> {waitMin, freeMin, fee, rule}` with rules DE 120 free then €45/h (sample agreement), IT 90 then €100/h, ES 60 then €38.6/h, PT 120 then €40/h, PL/other 120 then €40/h; `suggestSlots(day, cargo, supplier, fromMin) -> [{door, start, end, score, reasons}]` top 5; `reslot(day, bookingId, delayMin) -> {day, moves:[{id, fromDoor, fromStart, toDoor, toStart}], savedWaitMin} | {day, moves:[], noSlot:true}`.
- [ ] Tests: suggestions never overlap existing and respect doorFit; reslot output has no overlaps; delay past 22:00 → noSlot; waitingCost zero inside free time; labour need > have flagged.
- [ ] Implement (reslot: earliest compatible gap after new ETA; if a later-slotted truck is already in yard at a compatible door, swap); commit.

### Task 4: Shell, i18n, control tower
**Files:** `rampa/index.html`, `rampa/styles.css`, `rampa/app.js`, `rampa/i18n.js`.
- [ ] Hash routes `#tower`, `#book`, `#driver`, `#labour`, `#insights`; EN/DE toggle persisted in localStorage (try/catch).
- [ ] Tower: KPI strip (turnaround, avg wait, on-time %, door utilisation, Standgeld exposure €), door timeline (36 rows × hours, now-line, status colours), yard queue with "call to door", sim clock (play/pause/speed), "Inject delay" panel showing reslot moves.
- [ ] Playwright screenshot at 1280 and 400; no console errors; commit.

### Task 5: Booking flow
- [ ] Cargo form (supplier, pallets, mixed, cartons, ASN, temp, ADR, EPAL, date) → live duration card with parts bar + band → 5 slot suggestions with reasons → confirm → booking appears on tower. Commit.

### Task 6: Driver screen
- [ ] Phone frame; language picker (7); states: en route (ETA, slot), "I'm late" → reslot result, gate QR (inline SVG), "go to door N", unloading, EPAL receipt, done. Commit.

### Task 7: Labour + insights
- [ ] Labour: hourly need vs have bars per zone, shortage rows, throttle hint. Insights: supplier scorecard (on-time, ASN accuracy, avg unload vs predicted), slow-receipt causes bar, Standgeld log table with country rule. Commit.

### Task 8: Verify, publish, push
- [ ] `node --test rampa/` green; Playwright pass at 400/720/1280 × light/dark, zero console errors; publish via publish_files; commit and push to `claude/funny-hypatia-v4bo5a`.

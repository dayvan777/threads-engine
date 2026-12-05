# Movescan iOS app — design

Approved by the owner in chat on 2026-12-05 ("да").

## Intent
Movescan exists as a web app (AI apartment scan → volume, van, helpers, price guide for moves in Germany).
The owner wants a real iPhone app on TestFlight / App Store: same product, a native camera, more trust
and virality than a website. The owner does no manual work beyond entering keys in secure forms
and clicking where told.

## Goals
- Stage 1: an iOS app in TestFlight that does the full flow against the live backend:
  consent → capture (video walk-through or photos) → analysing → result → edit inventory →
  share / find helpers (waitlist).
- Same numbers as the web: shared domain code (`src/domain`), same API, same i18n (de, en).
- Looks and moves like the website's current design (Funnel Display/Sans, coal / cream / sand,
  calm purposeful motion), following `movescan/CLAUDE.md`. References from Appllama (iOS apps).

## Non-goals (stage 1)
- LiDAR / RoomPlan scanning (stage 2, native module in the same project).
- Accounts, push notifications, Android release, the moving marketplace.

## Anti-goals
- A website in a wrapper (Apple guideline 4.2 rejections; feels fake).
- Any "AI-generated look" listed as banned in `movescan/CLAUDE.md`.
- Fake reviews, ratings, press logos; claims about "EU servers".

## Constraints
- No Mac: build and sign in the cloud with Expo EAS. Development and checks happen here on Linux
  (TypeScript, unit tests, `expo export` bundle, web preview of screens for screenshots).
- The owner has an Apple Developer account and an iPhone.
- Backend: the existing Next.js API on Vercel. Previews are behind Vercel login, so the app
  needs a public production deployment.
- The API requires a Cloudflare Turnstile token on scan creation and identifies the device
  by a cookie.
- Frames: max 30, longest side 1024 px, JPEG quality 0.7, video frames every 2 s up to 24
  (`src/client/extractFrames.ts`, `src/domain/frames.ts`).

## Approaches considered
1. **Expo (React Native) — chosen.** Native app in TypeScript; reuses domain logic, i18n and API;
   EAS builds and submits to TestFlight without a Mac; RoomPlan can be added later as a native module.
2. Capacitor wrapper around the website — fast, but risks App Review 4.2 and does not feel native.
3. SwiftUI — best for RoomPlan, but nothing can be run or checked here without a Mac.

## Decided
- Expo app in `movescan/mobile/` (Expo SDK latest, expo-router, TypeScript strict).
- Shared code imported from `movescan/src/domain` and `movescan/src/lib/i18n` through Metro
  `watchFolders`; modules resolve from `mobile/node_modules` so EAS (which installs only in `mobile/`)
  builds work.
- Same backend endpoints: `POST /api/scans`, PUT frames to the returned upload URLs,
  `POST /api/scans/:id/analyze` (+ polling `GET /api/scans/:id`), `PATCH /api/scans/:id`,
  `POST /api/scans/:id/share`, `/api/waitlist`.

## Builder's calls (stated, owner can correct)
- Captcha: a hidden WebView renders the Turnstile widget on the site's domain and passes the token
  to the app, so the server stays unchanged. Fallback if Turnstile refuses WebView: an app-only
  verification path (Apple App Attest) added to the API.
- Device id: the app keeps its own random id and sends it as the same cookie.
- Capture: `expo-camera` in-app recording plus photo picker; frames from video via
  `expo-video-thumbnails` at `frameTimestamps()`, resized with `expo-image-manipulator`.
- Bundle id `de.movescan.app` (changeable before first TestFlight build); app name "Movescan".
- Network: the environment needs access to Expo's API (api.expo.dev, expo.dev) for EAS.
- Credentials: Expo token through the secure credential form; App Store Connect API key added
  by the owner on expo.dev (one guided step).

## Left to the builder
Screen-level layout and motion (from Appllama references, shown to the owner before building),
error states (same codes as the web), copy (reuse web i18n keys, add app-only keys in both locales).

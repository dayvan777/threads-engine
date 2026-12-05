# Movescan iOS app

Expo (SDK 58, expo-router) app. Shares domain code with the web app via the `@/*` alias (`../src`); mobile-only code lives in `src` under `~/*`.

## Run

```
npm install
npx expo start          # Expo Go / dev client
npm test && npm run typecheck
```

## Environment variables

| Variable | Purpose |
| --- | --- |
| `EXPO_PUBLIC_API_URL` | Public production domain of the web app (never a Vercel preview URL). |
| `EXPO_PUBLIC_TURNSTILE_SITE_KEY` | Cloudflare Turnstile site key. |
| `EXPO_PUBLIC_DEMO` | Local demo mode only. Never set it in an EAS environment. |
| `EAS_PROJECT_ID` | EAS project id; `extra.eas.projectId` is omitted when unset. |

`eas.json` deliberately contains no values. Set the `EXPO_PUBLIC_*` variables as EAS environment variables
(expo.dev project > Environment variables, or `eas env:create`) for the `preview` and `production` environments.

## Build and submit

```
npx eas-cli login
npx eas-cli init                                   # once; prints the project id
npx eas-cli build --platform ios --profile preview     # internal distribution
npx eas-cli build --platform ios --profile production  # build number auto-increments
npx eas-cli submit --platform ios --profile production # upload to TestFlight
```

After the App Store Connect app record exists, add its numeric id as `submit.production.ios.ascAppId` in `eas.json`.

Native modules: `expo-router` pulls in `react-native-gesture-handler`, `react-native-reanimated` and
`react-native-worklets` (peer dependencies of its drawer layout), at versions outside SDK 58. The app uses none of them, so
`package.json` excludes them from autolinking (`expo.autolinking.exclude`). Using `expo-router/drawer` or the JS stack
needs them: then remove the exclusion and add them with the versions in `node_modules/expo/bundledNativeModules.json`.

Permission texts: German in `locales/de.json` (also the Info.plist base), English in `locales/en.json`.

## One-time owner setup

1. Create the app record in App Store Connect (bundle id `de.movescan.app`, name Movescan).
2. Create an App Store Connect API key (Users and Access > Integrations) and add it on expo.dev
   (project > Credentials > iOS > App Store Connect API key), so `eas submit` runs non-interactively.
3. Run `eas init` (it cannot write into the dynamic `app.config.ts`), then put the printed id into the EAS environment
   variable `EAS_PROJECT_ID`. Also `export EAS_PROJECT_ID=...` in the local shell that runs `eas build`/`eas submit`.
4. Set the other EAS environment variables above.

## Privacy manifest

Declared in `app.config.ts` (`ios.privacyManifests`): no tracking, no tracking domains. Collected data, all linked to the
user (scans are tied to the device id) and none used for tracking, purpose app functionality: photos/videos (room frames),
email address (notify/waitlist opt-in), device id (cookie `msd`, also the per-device quota), coarse location (waitlist
country and postal code), other data (planned move month). Use the same answers in the App Store privacy label.
Required-reason APIs: file timestamp C617.1 and disk space E174.1 (expo-file-system, React Native), system boot time
35F9.1 (React Native), UserDefaults CA92.1 (expo-constants, expo-localization, React Native).

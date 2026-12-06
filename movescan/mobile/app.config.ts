import type { ExpoConfig } from "expo/config";
import de from "./locales/de.json";

// German permission texts are the base (Info.plist); locales/*.json localise them per device language.
const camera = de.ios.NSCameraUsageDescription;
const microphone = de.ios.NSMicrophoneUsageDescription;
const photos = de.ios.NSPhotoLibraryUsageDescription;
const coal = "#0b0a09";

// Set by `eas init` / the EAS build environment; omitted when unset.
const projectId = process.env.EAS_PROJECT_ID;

const config: ExpoConfig = {
  name: "Movescan",
  slug: "movescan",
  version: "1.0.0",
  orientation: "portrait",
  scheme: "movescan",
  userInterfaceStyle: "dark",
  backgroundColor: coal,
  icon: "./assets/icon.png",
  ios: {
    supportsTablet: false,
    bundleIdentifier: "de.movescan.app",
    infoPlist: {
      NSCameraUsageDescription: camera,
      NSMicrophoneUsageDescription: microphone,
      NSPhotoLibraryUsageDescription: photos,
      ITSAppUsesNonExemptEncryption: false,
      CFBundleDevelopmentRegion: "de",
      CFBundleLocalizations: ["de", "en"],
    },
    // Required-reason APIs used by React Native core and the Expo modules in
    // package.json: expo-file-system (file timestamp, disk space), expo-constants and
    // expo-localization (UserDefaults), React Native / Folly / boost (file timestamp,
    // system boot time).
    privacyManifests: {
      NSPrivacyTracking: false,
      NSPrivacyTrackingDomains: [],
      NSPrivacyAccessedAPITypes: [
        { NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategoryFileTimestamp", NSPrivacyAccessedAPITypeReasons: ["C617.1"] },
        { NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategorySystemBootTime", NSPrivacyAccessedAPITypeReasons: ["35F9.1"] },
        { NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategoryDiskSpace", NSPrivacyAccessedAPITypeReasons: ["E174.1"] },
        { NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategoryUserDefaults", NSPrivacyAccessedAPITypeReasons: ["CA92.1"] },
      ],
      // Everything is linked: scans hang off the device id (cookie msd) and the email/waitlist rows reference the scan id.
      // Apple's purpose list has no fraud-prevention value; the per-device quota guard falls under AppFunctionality.
      NSPrivacyCollectedDataTypes: [
        "NSPrivacyCollectedDataTypePhotosorVideos",
        "NSPrivacyCollectedDataTypeEmailAddress",
        "NSPrivacyCollectedDataTypeDeviceID",
        "NSPrivacyCollectedDataTypeCoarseLocation",
        "NSPrivacyCollectedDataTypeOtherDataTypes",
      ].map((type) => ({
        NSPrivacyCollectedDataType: type,
        NSPrivacyCollectedDataTypeLinked: true,
        NSPrivacyCollectedDataTypeTracking: false,
        NSPrivacyCollectedDataTypePurposes: ["NSPrivacyCollectedDataTypePurposeAppFunctionality"],
      })),
    },
  },
  locales: { de: "./locales/de.json", en: "./locales/en.json" },
  plugins: [
    "expo-router",
    "expo-font",
    "expo-localization",
    "expo-video",
    ["expo-splash-screen", { backgroundColor: coal, image: "./assets/splash-icon.png", imageWidth: 160 }],
    ["expo-camera", { cameraPermission: camera, microphonePermission: microphone, recordAudioAndroid: false }],
    // The tab bar accessory and the search-role scan button need iOS 26.
    ["expo-build-properties", { ios: { deploymentTarget: "26.0" } }],
    ["expo-image-picker", { photosPermission: photos, cameraPermission: camera, microphonePermission: microphone }],
  ],
  extra: projectId ? { eas: { projectId } } : {},
};

export default config;

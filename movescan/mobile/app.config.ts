import type { ExpoConfig } from "expo/config";

const camera = "Movescan nutzt die Kamera, damit du deine Wohnung filmen kannst. Die Bilder werden nur für die Analyse verwendet.";
const microphone = "Movescan nimmt keinen Ton auf.";
const photos = "Wähle Fotos deiner Räume für die Analyse aus.";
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
      NSPrivacyCollectedDataTypes: [
        { NSPrivacyCollectedDataType: "NSPrivacyCollectedDataTypePhotosorVideos", NSPrivacyCollectedDataTypeLinked: false,
          NSPrivacyCollectedDataTypeTracking: false, NSPrivacyCollectedDataTypePurposes: ["NSPrivacyCollectedDataTypePurposeAppFunctionality"] },
        { NSPrivacyCollectedDataType: "NSPrivacyCollectedDataTypeEmailAddress", NSPrivacyCollectedDataTypeLinked: false,
          NSPrivacyCollectedDataTypeTracking: false, NSPrivacyCollectedDataTypePurposes: ["NSPrivacyCollectedDataTypePurposeAppFunctionality"] },
        { NSPrivacyCollectedDataType: "NSPrivacyCollectedDataTypeDeviceID", NSPrivacyCollectedDataTypeLinked: false,
          NSPrivacyCollectedDataTypeTracking: false, NSPrivacyCollectedDataTypePurposes: ["NSPrivacyCollectedDataTypePurposeAppFunctionality"] },
      ],
    },
  },
  plugins: [
    "expo-router",
    "expo-font",
    "expo-localization",
    "expo-video",
    ["expo-splash-screen", { backgroundColor: coal, image: "./assets/splash-icon.png", imageWidth: 160 }],
    ["expo-camera", { cameraPermission: camera, microphonePermission: microphone, recordAudioAndroid: false }],
    ["expo-image-picker", { photosPermission: photos, cameraPermission: camera, microphonePermission: microphone }],
  ],
  extra: projectId ? { eas: { projectId } } : {},
};

export default config;

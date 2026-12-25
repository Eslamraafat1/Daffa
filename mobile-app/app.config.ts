import "tsx/cjs"; // Expo loads this file alone; tsx lets it read the shared brand and token files.
import type { ConfigContext, ExpoConfig } from "expo/config";
import { brand } from "./src/contract/brand";
import { tokens } from "./src/contract/tokens";
import en from "./locales/en.json";

const projectId = process.env.EAS_PROJECT_ID;
const variant = process.env.APP_VARIANT ?? "production";
/** Development and preview builds install next to the store build. */
const suffix = variant === "production" ? "" : `.${variant}`;

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: variant === "production" ? brand.name.en : `${brand.name.en} (${variant})`,
  slug: "daffa",
  ...(process.env.EXPO_OWNER ? { owner: process.env.EXPO_OWNER } : {}),
  version: "1.0.0",
  scheme: brand.scheme,
  orientation: "portrait",
  userInterfaceStyle: "automatic",
  icon: "./assets/icon.png",
  backgroundColor: tokens.light.bg,
  locales: { ar: "./locales/ar.json", en: "./locales/en.json" },
  ios: {
    bundleIdentifier: `${brand.app.iosBundleId}${suffix}`,
    supportsTablet: false,
    associatedDomains: [`applinks:${brand.domain}`],
    config: { usesNonExemptEncryption: false },
    infoPlist: {
      CFBundleAllowMixedLocalizations: true,
      LSApplicationQueriesSchemes: ["comgooglemaps", "waze", "whatsapp", "maps"],
      // The local network is needed only to reach a development server.
      ...(variant === "development" ? { NSAppTransportSecurity: { NSAllowsLocalNetworking: true } } : {}),
    },
    privacyManifests: {
      NSPrivacyTracking: false,
      NSPrivacyTrackingDomains: [],
      NSPrivacyCollectedDataTypes: [
        ["Name", true], ["EmailAddress", true], ["PhoneNumber", true], ["PhysicalAddress", true], ["PreciseLocation", true], ["PhotosorVideos", true],
        ["CustomerSupport", true], ["UserID", true], ["DeviceID", true], ["OtherFinancialInfo", true], ["PaymentInfo", true], ["SensitiveInfo", true],
      ].map(([type, linked]) => ({
        NSPrivacyCollectedDataType: `NSPrivacyCollectedDataType${type}`, NSPrivacyCollectedDataTypeLinked: linked as boolean, NSPrivacyCollectedDataTypeTracking: false,
        NSPrivacyCollectedDataTypePurposes: ["NSPrivacyCollectedDataTypePurposeAppFunctionality"],
      })),
      NSPrivacyAccessedAPITypes: [
        { NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategoryUserDefaults", NSPrivacyAccessedAPITypeReasons: ["CA92.1"] },
        { NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategoryFileTimestamp", NSPrivacyAccessedAPITypeReasons: ["C617.1", "3B52.1"] },
        { NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategorySystemBootTime", NSPrivacyAccessedAPITypeReasons: ["35F9.1"] },
        { NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategoryDiskSpace", NSPrivacyAccessedAPITypeReasons: ["E174.1"] },
      ],
    },
  },
  android: {
    package: `${brand.app.androidPackage}${suffix}`,
    adaptiveIcon: { foregroundImage: "./assets/adaptive-foreground.png", backgroundImage: "./assets/adaptive-background.png", monochromeImage: "./assets/adaptive-monochrome.png", backgroundColor: tokens.light.carbon },
    permissions: ["android.permission.CAMERA", "android.permission.ACCESS_COARSE_LOCATION", "android.permission.ACCESS_FINE_LOCATION", "android.permission.POST_NOTIFICATIONS", "android.permission.VIBRATE"],
    // Location stays while-in-use: the shift runs in a visible foreground service, so background access is never requested.
    blockedPermissions: ["android.permission.ACCESS_BACKGROUND_LOCATION", "android.permission.RECORD_AUDIO", "android.permission.READ_EXTERNAL_STORAGE", "android.permission.WRITE_EXTERNAL_STORAGE", "android.permission.READ_MEDIA_IMAGES", "android.permission.READ_MEDIA_VIDEO", "android.permission.SYSTEM_ALERT_WINDOW"],
    intentFilters: [{ action: "VIEW", autoVerify: true, category: ["BROWSABLE", "DEFAULT"], data: ["/ar/track", "/en/track"].map((pathPrefix) => ({ scheme: "https", host: brand.domain, pathPrefix })) }],
    // A backup restored on another phone would bring back queued deliveries that belong to this one.
    allowBackup: false,
    predictiveBackGestureEnabled: true,
    ...(process.env.GOOGLE_SERVICES_JSON ? { googleServicesFile: process.env.GOOGLE_SERVICES_JSON } : {}),
  },
  web: { bundler: "metro", output: "single", favicon: "./assets/favicon.png" },
  plugins: [
    "expo-router",
    "expo-status-bar",
    ["expo-localization", { supportsRTL: true, supportedLocales: { ios: ["ar", "en"], android: ["ar", "en"] } }],
    ["expo-splash-screen", { image: "./assets/splash.png", imageWidth: 112, resizeMode: "contain", backgroundColor: tokens.light.bg, dark: { image: "./assets/splash-dark.png", backgroundColor: tokens.dark.bg } }],
    ["expo-font", { fonts: [] }],
    "expo-image",
    "expo-web-browser",
    ["expo-secure-store", { configureAndroidBackup: true, faceIDPermission: false }],
    ["expo-location", {
      locationWhenInUsePermission: en.ios.NSLocationWhenInUseUsageDescription, locationAlwaysAndWhenInUsePermission: false, locationAlwaysPermission: false, motionUsagePermission: false, locationFullAccuracyPermission: false,
      isIosBackgroundLocationEnabled: true, isAndroidBackgroundLocationEnabled: false, isAndroidForegroundServiceEnabled: true, androidForegroundServiceIcon: "./assets/notification.png",
    }],
    ["expo-camera", { cameraPermission: en.ios.NSCameraUsageDescription, microphonePermission: false, recordAudioAndroid: false }],
    ["expo-image-picker", { photosPermission: en.ios.NSPhotoLibraryUsageDescription, cameraPermission: en.ios.NSCameraUsageDescription, microphonePermission: false }],
    ["expo-notifications", { icon: "./assets/notification.png", color: tokens.light.carbon }],
    "@maplibre/maplibre-react-native",
  ],
  experiments: { typedRoutes: true, reactCompiler: true },
  extra: { ...(projectId ? { eas: { projectId } } : {}) },
});

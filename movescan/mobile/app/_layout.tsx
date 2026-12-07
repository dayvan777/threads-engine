// Per-weight imports, so only the five weights we use are bundled.
import { FunnelDisplay_600SemiBold } from "@expo-google-fonts/funnel-display/600SemiBold";
import { FunnelDisplay_700Bold } from "@expo-google-fonts/funnel-display/700Bold";
import { FunnelSans_400Regular } from "@expo-google-fonts/funnel-sans/400Regular";
import { FunnelSans_500Medium } from "@expo-google-fonts/funnel-sans/500Medium";
import { FunnelSans_600SemiBold } from "@expo-google-fonts/funnel-sans/600SemiBold";
import { useFonts } from "expo-font";
import { getLocales } from "expo-localization";
import { Stack, usePathname, useRouter } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo } from "react";
import { Platform } from "react-native";
import { ConfigBanner } from "~/components/ConfigBanner";
import { useReduceMotion } from "~/components/useReduceMotion";
import { hasApiBaseUrl } from "~/lib/config";
import { pickLocale } from "~/lib/locale";
import { DraftProvider } from "~/scan/DraftProvider";
import { FestpreisProvider } from "~/scan/FestpreisProvider";
import { PlanProvider } from "~/scan/PlanProvider";
import { ScanProvider, useScan } from "~/scan/ScanProvider";
import { colors, fonts } from "~/theme";
import { DialogHost } from "~/ui/dialogs";

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    [fonts.display600]: FunnelDisplay_600SemiBold,
    [fonts.display700]: FunnelDisplay_700Bold,
    [fonts.sans400]: FunnelSans_400Regular,
    [fonts.sans500]: FunnelSans_500Medium,
    [fonts.sans600]: FunnelSans_600SemiBold,
  });
  const locale = useMemo(() => pickLocale(getLocales().map((l) => l.languageCode)), []);

  return (
    <ScanProvider locale={locale}>
      <PlanProvider>
        <DraftProvider>
          <FestpreisProvider>
            {/* A font that fails to load falls back to the system face rather than blocking the app. */}
            <Screens fontsReady={fontsLoaded || fontError !== null} />
          </FestpreisProvider>
        </DraftProvider>
      </PlanProvider>
    </ScanProvider>
  );
}

/**
 * Form sheets are native sheets with detents on iOS; on the web they are transparent modals that draw the same
 * sheet over the screen below (ui/SheetScreen.web.tsx).
 */
const sheet = (detents: "fitToContents" | number[]) =>
  Platform.OS === "web"
    ? ({ presentation: "transparentModal", animation: "fade", contentStyle: { backgroundColor: "transparent" } } as const)
    : ({
        presentation: "formSheet",
        sheetAllowedDetents: detents,
        sheetGrabberVisible: true,
        sheetCornerRadius: 38,
        contentStyle: { backgroundColor: colors.bg },
      } as const);

/** Keeps the splash up until the fonts are in and any saved scan has been read. */
function Screens({ fontsReady }: { fontsReady: boolean }) {
  const { ready } = useScan();
  const reduceMotion = useReduceMotion();
  const show = fontsReady && ready;

  useEffect(() => {
    if (show) void SplashScreen.hideAsync();
  }, [show]);

  if (!show) return null;
  return (
    <>
      <StatusBar style="dark" />
      <FollowScan />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
          animation: reduceMotion ? "none" : "default",
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="consent" options={sheet("fitToContents")} />
        <Stack.Screen name="how" options={sheet("fitToContents")} />
        <Stack.Screen name="day" options={sheet("fitToContents")} />
        <Stack.Screen name="add" options={sheet([0.6, 1])} />
        <Stack.Screen name="share" options={sheet([1])} />
        <Stack.Screen name="festpreis/anfragen" options={sheet([1])} />
        <Stack.Screen name="festpreis/angebote" />
        <Stack.Screen name="festpreis/buchen" options={sheet([1])} />
        <Stack.Screen name="example" options={{ presentation: Platform.OS === "web" ? "card" : "modal" }} />
        <Stack.Screen name="scan/capture" options={{ presentation: "fullScreenModal", contentStyle: { backgroundColor: "#000" } }} />
        {/* A running scan has nothing to swipe back to. */}
        <Stack.Screen name="scan/progress" options={{ presentation: "fullScreenModal", gestureEnabled: false, contentStyle: { backgroundColor: colors.card } }} />
      </Stack>
      <DialogHost />
      {__DEV__ && !hasApiBaseUrl() ? <ConfigBanner /> : null}
    </>
  );
}

/**
 * A scan that is running, queued or failed (also one restored after a relaunch) is shown on the analysing screen,
 * wherever the user is; the camera hands over to it itself.
 */
function FollowScan() {
  const { state } = useScan();
  const router = useRouter();
  const path = usePathname();
  const busy = state.k === "preparing" || state.k === "uploading" || state.k === "analyzing" || state.k === "queued" || state.k === "failed";
  useEffect(() => {
    if (busy && path !== "/scan/progress" && path !== "/scan/capture" && path !== "/consent") router.push("/scan/progress");
  }, [busy, path, router]);
  return null;
}

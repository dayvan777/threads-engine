// Per-weight imports, so only the seven weights we use are bundled.
import { FunnelDisplay_600SemiBold } from "@expo-google-fonts/funnel-display/600SemiBold";
import { FunnelDisplay_700Bold } from "@expo-google-fonts/funnel-display/700Bold";
import { FunnelDisplay_800ExtraBold } from "@expo-google-fonts/funnel-display/800ExtraBold";
import { FunnelSans_400Regular } from "@expo-google-fonts/funnel-sans/400Regular";
import { FunnelSans_500Medium } from "@expo-google-fonts/funnel-sans/500Medium";
import { FunnelSans_600SemiBold } from "@expo-google-fonts/funnel-sans/600SemiBold";
import { FunnelSans_700Bold } from "@expo-google-fonts/funnel-sans/700Bold";
import { useFonts } from "expo-font";
import { getLocales } from "expo-localization";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo } from "react";
import { ConfigBanner } from "~/components/ConfigBanner";
import { useReduceMotion } from "~/components/useReduceMotion";
import { hasApiBaseUrl } from "~/lib/config";
import { pickLocale } from "~/lib/locale";
import { ScanProvider, useScan } from "~/scan/ScanProvider";
import { colors, fonts } from "~/theme";

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    [fonts.display600]: FunnelDisplay_600SemiBold,
    [fonts.display700]: FunnelDisplay_700Bold,
    [fonts.display800]: FunnelDisplay_800ExtraBold,
    [fonts.sans400]: FunnelSans_400Regular,
    [fonts.sans500]: FunnelSans_500Medium,
    [fonts.sans600]: FunnelSans_600SemiBold,
    [fonts.sans700]: FunnelSans_700Bold,
  });
  const locale = useMemo(() => pickLocale(getLocales().map((l) => l.languageCode)), []);

  return (
    <ScanProvider locale={locale}>
      {/* A font that fails to load falls back to the system face rather than blocking the app. */}
      <Screens fontsReady={fontsLoaded || fontError !== null} />
    </ScanProvider>
  );
}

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
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.paper },
          animation: reduceMotion ? "none" : "default",
        }}
      >
        {/* A running or finished scan has nothing to swipe back to. */}
        <Stack.Screen name="scan/progress" options={{ gestureEnabled: false }} />
        <Stack.Screen name="scan/result" options={{ gestureEnabled: false }} />
      </Stack>
      {__DEV__ && !hasApiBaseUrl() ? <ConfigBanner /> : null}
    </>
  );
}

import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { type ComponentProps, useEffect, useMemo } from 'react';
import { LogBox } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ConfirmHost } from '@/components/confirm';
import { Insets } from '@/components/insets';
import { StampHost } from '@/components/stamp-host';
import { ToastHost } from '@/components/toast';
import { RecoveryScreen } from '@/features/recovery/screen';
import { hideSplash, keepSplash } from '@/lib/splash';
import { useAutoCross } from '@/state/auto';
import { useIncoming } from '@/state/inbox';
import { useKinSync } from '@/state/kin';
import { usePlusSync } from '@/state/plus';
import { useReminderLinks, useReminderSync } from '@/state/reminders';
import { useShortcuts } from '@/state/shortcuts';
import { useStore } from '@/state/store';
import { useWidgetSync } from '@/state/widgets';
import { dark, light, ThemeContext } from '@/theme';
import { paintShell, useSystemScheme } from '@/theme/scheme';

const WEB = process.env.EXPO_OS === 'web';

/** Посилання з віджета, таймера чи сповіщення відкриває екран поверх вкладок, щоб було куди повернутись. */
export const unstable_settings = { anchor: '(tabs)' };
// До знайомства вкладок ще немає, тому якір там свідомо не працює: це не помилка.
LogBox.ignoreLogs(['Expo Router skipped the anchor']);

keepSplash();

/** Шторка: системна на iOS, Dialog поверх екрана на вебі. */
const sheet: ComponentProps<typeof Stack.Screen>['options'] = WEB
  ? { presentation: 'transparentModal', contentStyle: { backgroundColor: 'transparent' } }
  : { presentation: 'formSheet', sheetAllowedDetents: [1], sheetGrabberVisible: true, sheetCornerRadius: 28 };

export default function RootLayout() {
  const [loaded, failed] = useFonts({
    'DelaGothicOne-Regular': require('@/assets/fonts/DelaGothicOne-Regular.ttf'),
    'DINish-Medium': require('@/assets/fonts/DINish-Medium.ttf'),
    'DINish-Bold': require('@/assets/fonts/DINish-Bold.ttf'),
  });
  const ready = useStore((s) => s.ready);
  const lost = useStore((s) => s.lost);
  const appearance = useStore((s) => s.settings.appearance);
  const system = useSystemScheme();
  const isDark = (appearance === 'system' ? system : appearance) === 'dark';
  const theme = isDark ? dark : light;
  const show = (ready || lost) && (loaded || failed !== null);
  useReminderSync();
  useWidgetSync();
  usePlusSync();
  useAutoCross();

  useEffect(() => {
    if (show) hideSplash();
  }, [show]);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(theme.paper).catch(() => {});
    paintShell(theme);
  }, [theme]);

  const navigation = useMemo(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: { ...base.colors, background: theme.paper, card: theme.card, text: theme.ink, primary: theme.ink, border: theme.line },
    };
  }, [isDark, theme]);

  if (!show) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: theme.paper }}>
      <ThemeContext value={theme}>
        <ThemeProvider value={navigation}>
          <Insets>
            {lost ? (
              <>
                <StatusBar style={isDark ? 'light' : 'dark'} />
                <RecoveryScreen />
              </>
            ) : (
              <Screens paper={theme.paper} />
            )}
            <StampHost />
            <ToastHost />
            <ConfirmHost />
          </Insets>
        </ThemeProvider>
      </ThemeContext>
    </GestureHandlerRootView>
  );
}

function Screens({ paper }: { paper: string }) {
  const onboarded = useStore((s) => s.onboarded);
  useReminderLinks();
  useShortcuts();
  useIncoming();
  useKinSync();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: paper } }}>
      <Stack.Protected guard={onboarded} redirectTo={{ name: 'welcome' }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="stamp" options={sheet} />
        <Stack.Screen name="trip" options={sheet} />
        <Stack.Screen name="traveler" options={sheet} />
        <Stack.Screen name="country/[code]" options={sheet} />
        <Stack.Screen name="green-card" options={sheet} />
        <Stack.Screen name="embroidery" options={sheet} />
        <Stack.Screen name="icons" options={sheet} />
        <Stack.Screen name="plus" options={sheet} />
        <Stack.Screen name="settings" />
        <Stack.Screen name="widgets" />
        <Stack.Screen name="photos" />
        <Stack.Screen name="timeline" />
        <Stack.Screen name="ticket" />
        <Stack.Screen name="crossing/[id]" />
        <Stack.Screen name="article/[id]" />
        {/* Не модальний: з таймера можна відкрити статтю, а вона не лягає поверх модального екрана. */}
        <Stack.Screen name="queue" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="share" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="year" options={{ animation: 'fade' }} />
        <Stack.Screen name="kin" />
      </Stack.Protected>
      <Stack.Protected guard={!onboarded} redirectTo={{ name: '(tabs)' }}>
        <Stack.Screen name="welcome" />
      </Stack.Protected>
      {/* Код від рідних можуть відкрити ще до знайомства із застосунком. */}
      <Stack.Screen name="r" />
    </Stack>
  );
}

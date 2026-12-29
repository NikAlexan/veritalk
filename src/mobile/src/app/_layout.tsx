import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';

import { DraftProvider } from '@/analysis/draft-context';
import { SessionProvider, useSession } from '@/session/session-context';
import { useColors } from '@/theme/colors';
import { font, FONT_FILES } from '@/theme/fonts';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colors = useColors();
  const base = useColorScheme() === 'dark' ? DarkTheme : DefaultTheme;
  const [fontsLoaded, fontError] = useFonts(FONT_FILES);
  const [sessionReady, setSessionReady] = useState(false);
  const onSessionReady = useCallback(() => setSessionReady(true), []);
  // Without the fonts the app still opens, in the system font.
  const fontsDone = fontsLoaded || fontError !== null;

  useEffect(() => {
    if (fontsDone && sessionReady) SplashScreen.hide();
  }, [fontsDone, sessionReady]);

  const theme = {
    ...base,
    colors: {
      ...base.colors,
      background: colors.background,
      card: colors.background,
      text: colors.text,
      primary: colors.text,
      border: colors.border,
    },
  };
  return (
    <ThemeProvider value={theme}>
      <SessionProvider onReady={onSessionReady}>
        <DraftProvider>{fontsDone && <Screens />}</DraftProvider>
      </SessionProvider>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}

/** The app opens after sign-in and the consent screen. The crisis contacts are always open (SR-8). */
function Screens() {
  const { user, consents } = useSession();
  const signedIn = user !== null;
  return (
    <Stack
      screenOptions={{
        headerShadowVisible: false,
        headerTitleStyle: { fontFamily: font.semibold, fontSize: 18 },
        headerBackButtonDisplayMode: 'minimal',
      }}>
      <Stack.Protected
        guard={signedIn && consents.answered}
        redirectTo={signedIn ? 'consent' : 'sign-in'}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="text-input" options={{ title: 'Текст разговора' }} />
        <Stack.Screen name="speakers" options={{ title: 'Кто что сказал' }} />
        <Stack.Screen name="safe-response" options={{ title: 'Сначала помощь' }} />
        <Stack.Screen name="report" options={{ title: 'Отчёт' }} />
        <Stack.Screen name="share" options={{ title: 'Доступ к отчёту' }} />
        <Stack.Screen name="share-preview" options={{ title: 'Что увидит близкий' }} />
        <Stack.Screen name="shared-report" options={{ title: 'Отчёт от близкого' }} />
      </Stack.Protected>
      <Stack.Protected guard={signedIn} redirectTo="sign-in">
        <Stack.Screen name="consent" options={{ title: 'Согласие' }} />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn} redirectTo={consents.answered ? '(tabs)' : 'consent'}>
        <Stack.Screen name="sign-in" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Screen name="crisis-contacts" options={{ title: 'Кризисные контакты' }} />
    </Stack>
  );
}

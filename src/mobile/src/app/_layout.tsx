import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';

import { ReportProvider } from '@/analysis/report-context';

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <ReportProvider>
        <Stack>
          <Stack.Screen name="index" options={{ title: 'VeriTalk' }} />
          <Stack.Screen name="consent" options={{ title: 'Согласие' }} />
          <Stack.Screen name="sign-in" options={{ title: 'Вход' }} />
          <Stack.Screen name="text-input" options={{ title: 'Текст разговора' }} />
          <Stack.Screen name="safe-response" options={{ title: 'Сначала помощь' }} />
          <Stack.Screen name="report" options={{ title: 'Отчёт' }} />
          <Stack.Screen name="crisis-contacts" options={{ title: 'Кризисные контакты' }} />
          <Stack.Screen name="history" options={{ title: 'История' }} />
          <Stack.Screen name="share" options={{ title: 'Поделиться с близким' }} />
          <Stack.Screen name="shared-report" options={{ title: 'Отчёт от близкого' }} />
          <Stack.Screen name="settings" options={{ title: 'Настройки' }} />
        </Stack>
      </ReportProvider>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}

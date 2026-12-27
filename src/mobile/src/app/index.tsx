import { LinkButton } from '@/components/link-button';
import { Screen } from '@/components/screen';
import { ServerStatusCard } from '@/components/server-status-card';

export default function HomeScreen() {
  return (
    <Screen>
      <ServerStatusCard />
      <LinkButton href="/text-input" label="Проверить разговор" primary />
      <LinkButton href="/crisis-contacts" label="Кризисные контакты" />
      <LinkButton href="/history" label="История" />
      <LinkButton href="/shared-report" label="Отчёт от близкого" />
      <LinkButton href="/consent" label="Согласие" />
      <LinkButton href="/sign-in" label="Вход" />
      <LinkButton href="/settings" label="Настройки" />
    </Screen>
  );
}

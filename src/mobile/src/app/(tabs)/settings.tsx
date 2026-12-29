import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { api } from '@/api/config';
import type { Consents } from '@/api/types';
import { AppText } from '@/components/app-text';
import { RowGroup } from '@/components/card';
import {
  ChatCircleTextIcon,
  ClockCounterClockwiseIcon,
  FileTextIcon,
  SignOutIcon,
  TrashIcon,
  UserIcon,
} from '@/components/icons';
import { PressableRow, Row, SwitchRow } from '@/components/row';
import { Section, TabScreen } from '@/components/screen';
import { ServerStatusRow } from '@/components/server-status-row';
import { describeProblem } from '@/content/problems';
import { useSession } from '@/session/session-context';

export default function SettingsScreen() {
  const router = useRouter();
  const { user, consents, setConsents, signOut, deleteAccount } = useSession();
  // Shown while the server saves it. If that fails, the switch goes back.
  const [saving, setSaving] = useState<Consents | null>(null);
  const shown = saving ?? consents;

  async function change(part: Partial<Consents>) {
    const next = { ...consents, ...part };
    setSaving(next);
    const result = await setConsents(next);
    setSaving(null);
    if (!result.ok) Alert.alert('Настройка не сохранена', describeProblem(result.code));
  }

  async function removeReports() {
    const result = await api.deleteAllReports();
    if (result.ok) Alert.alert('Отчёты удалены');
    else Alert.alert('Отчёты не удалены', describeProblem(result.code));
  }

  async function removeAccount() {
    const result = await deleteAccount();
    if (!result.ok) Alert.alert('Аккаунт не удалён', describeProblem(result.code));
  }

  return (
    <TabScreen title="Настройки">
      <Section title="Аккаунт">
        <RowGroup>
          <Row
            icon={UserIcon}
            title={user?.name ?? user?.email ?? ''}
            text={user?.name ? user.email : undefined}
          />
          <PressableRow
            icon={SignOutIcon}
            title="Выйти"
            end={null}
            onPress={() => confirm('Выйти из аккаунта?', undefined, 'Выйти', signOut)}
          />
        </RowGroup>
      </Section>

      <Section title="Согласие">
        <RowGroup>
          <SwitchRow
            icon={ChatCircleTextIcon}
            title="Анализ текста"
            text="Нужен для проверки"
            value={shown.analysis}
            onChange={(analysis) => void change({ analysis })}
          />
          <SwitchRow
            icon={ClockCounterClockwiseIcon}
            title="Сохранение отчётов"
            text="Для новых проверок"
            value={shown.storage}
            onChange={(storage) => void change({ storage })}
          />
          <PressableRow
            icon={FileTextIcon}
            title="Условия согласия"
            onPress={() => router.push('/consent')}
          />
        </RowGroup>
      </Section>

      <Section title="Данные">
        <RowGroup>
          <PressableRow
            icon={TrashIcon}
            title="Удалить все отчёты"
            color="onDangerSoft"
            end={null}
            onPress={() =>
              confirm(
                'Удалить все отчёты?',
                'Близкие тоже перестанут их видеть. Отменить это нельзя.',
                'Удалить',
                removeReports,
              )
            }
          />
          <PressableRow
            icon={TrashIcon}
            title="Удалить аккаунт"
            color="onDangerSoft"
            end={null}
            onPress={() =>
              confirm(
                'Удалить аккаунт?',
                'Все отчёты и данные будут удалены. Отменить это нельзя.',
                'Удалить',
                removeAccount,
              )
            }
          />
        </RowGroup>
      </Section>

      <Section title="Соединение">
        <RowGroup>
          <ServerStatusRow />
        </RowGroup>
      </Section>
      <AppText variant="small" color="textSecondary">
        VeriTalk {Constants.expoConfig?.version}
      </AppText>
    </TabScreen>
  );
}

function confirm(
  title: string,
  text: string | undefined,
  action: string,
  run: () => Promise<void>,
) {
  Alert.alert(title, text, [
    { text: 'Отмена', style: 'cancel' },
    { text: action, style: 'destructive', onPress: () => void run() },
  ]);
}

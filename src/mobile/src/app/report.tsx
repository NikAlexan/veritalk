import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { useDraft } from '@/analysis/draft-context';
import { api } from '@/api/config';
import type { OwnReport } from '@/api/types';
import { useLoaded } from '@/api/use-loaded';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { ContactsRow } from '@/components/contacts-row';
import { EmptyState } from '@/components/empty-state';
import { FileTextIcon, ShareNetworkIcon, TrashIcon } from '@/components/icons';
import { Loading, LoadProblem } from '@/components/problem';
import { ReportView } from '@/components/report-view';
import { Screen } from '@/components/screen';
import { plural } from '@/content/format';
import { reportRoute } from '@/content/navigation';
import { describeProblem } from '@/content/problems';
import { space } from '@/theme/layout';

export default function ReportScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return id === undefined ? <NewestReport /> : <SavedReport id={id} />;
}

/** The result of the analysis that has just finished. */
function NewestReport() {
  const router = useRouter();
  const { fresh } = useDraft();
  if (fresh !== null) return <Report report={fresh.report} messages={fresh.messages} />;
  return (
    <Screen>
      <EmptyState icon={FileTextIcon} title="Отчёт закрыт">
        <Button label="Проверить разговор" onPress={() => router.replace('/text-input')} />
      </EmptyState>
      <ContactsRow />
    </Screen>
  );
}

function SavedReport({ id }: { id: string }) {
  const { data, problem, reload } = useLoaded(useCallback(() => api.report(id), [id]));
  if (data !== null) return <Report report={data} />;
  return (
    <Screen>
      {problem === null ? <Loading /> : <LoadProblem code={problem} onRetry={reload} />}
      <ContactsRow />
    </Screen>
  );
}

function Report({ report, messages }: { report: OwnReport; messages?: string[] }) {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; helpSeen?: string }>();
  const { closeFresh } = useDraft();
  const [deleting, setDeleting] = useState(false);
  const { id, level, shareCount } = report;

  // Also for a link that leads straight to the report (SR-5).
  if (level === 'high' && params.helpSeen === undefined) {
    return <Redirect href={reportRoute(level, params.id === undefined ? {} : { id: params.id })} />;
  }

  async function remove(reportId: string) {
    setDeleting(true);
    const result = await api.deleteReport(reportId);
    setDeleting(false);
    if (!result.ok && result.code !== 'not_found') {
      return Alert.alert('Отчёт не удалён', describeProblem(result.code));
    }
    router.dismissAll();
    closeFresh();
  }

  function confirmDeletion(reportId: string) {
    Alert.alert('Удалить отчёт?', 'Близкие тоже перестанут его видеть. Отменить это нельзя.', [
      { text: 'Отмена', style: 'cancel' },
      { text: 'Удалить', style: 'destructive', onPress: () => void remove(reportId) },
    ]);
  }

  return (
    <Screen>
      <ReportView content={report} messages={messages} />
      {id === null ? (
        <>
          <AppText variant="small" color="textSecondary">
            Отчёт не сохранён и исчезнет, когда вы закроете приложение.
          </AppText>
          <Button
            kind="secondary"
            icon={ShareNetworkIcon}
            label="Отправить текстом"
            onPress={() => router.push('/share-preview')}
          />
        </>
      ) : (
        <View style={styles.actions}>
          {shareCount > 0 && (
            <AppText variant="small" color="textSecondary">
              Доступ открыт: {plural(shareCount, 'человек', 'человека', 'человек')}.
            </AppText>
          )}
          <Button
            icon={ShareNetworkIcon}
            label="Поделиться с близким"
            onPress={() => router.push({ pathname: '/share', params: { id } })}
          />
          <Button
            kind="danger"
            icon={TrashIcon}
            label="Удалить отчёт"
            busy={deleting}
            onPress={() => confirmDeletion(id)}
          />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: {
    gap: space.sm,
  },
});

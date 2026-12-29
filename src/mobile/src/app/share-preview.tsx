import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Share } from 'react-native';

import { useDraft } from '@/analysis/draft-context';
import { api } from '@/api/config';
import type { ReportContent } from '@/api/types';
import { useLoaded } from '@/api/use-loaded';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ShareNetworkIcon } from '@/components/icons';
import { Loading, LoadProblem, ProblemText } from '@/components/problem';
import { ReportView } from '@/components/report-view';
import { Screen } from '@/components/screen';
import { shareText } from '@/content/share-text';

/** Everything the relative will see, before anything is shared (SR-14). */
export default function SharePreviewScreen() {
  const { id, email } = useLocalSearchParams<{ id?: string; email?: string }>();
  const { fresh } = useDraft();
  if (id !== undefined) return <SavedPreview id={id} email={email} />;
  // A report that was not saved can only be sent as text.
  return fresh === null ? <Redirect href="/history" /> : <TextPreview content={fresh.report} />;
}

function SavedPreview({ id, email }: { id: string; email?: string }) {
  const router = useRouter();
  const { data, problem, reload } = useLoaded(useCallback(() => api.sharePreview(id), [id]));
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (data === null) {
    return (
      <Screen>
        {problem === null ? <Loading /> : <LoadProblem code={problem} onRetry={reload} />}
      </Screen>
    );
  }
  if (email === undefined) return <TextPreview content={data} />;

  async function open(recipient: string) {
    setFailure(null);
    setBusy(true);
    const result = await api.share(id, recipient);
    setBusy(false);
    if (!result.ok) return setFailure(result.code);
    router.back();
  }

  return (
    <Screen
      footer={
        <>
          {failure !== null && <ProblemText code={failure} />}
          <Button label="Открыть доступ" busy={busy} onPress={() => void open(email)} />
        </>
      }>
      <AppText>
        Так отчёт увидит <AppText variant="bodyStrong">{email}</AppText>
      </AppText>
      <ReportView content={data} userLabel={data.owner.name ?? data.owner.email} />
    </Screen>
  );
}

function TextPreview({ content }: { content: ReportContent }) {
  const message = shareText(content);
  function send() {
    Share.share({ message }).catch(() =>
      Alert.alert('Не удалось открыть список получателей', 'Попробуйте ещё раз.'),
    );
  }
  return (
    <Screen footer={<Button icon={ShareNetworkIcon} label="Выбрать получателя" onPress={send} />}>
      <AppText>Отозвать отправленное сообщение из VeriTalk нельзя.</AppText>
      <Card>
        <AppText>{message}</AppText>
      </Card>
    </Screen>
  );
}

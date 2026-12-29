import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert } from 'react-native';

import { api } from '@/api/config';
import type { Share } from '@/api/types';
import { useLoaded } from '@/api/use-loaded';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { RowGroup } from '@/components/card';
import { ShareNetworkIcon, UserIcon, XIcon } from '@/components/icons';
import { Loading, LoadProblem } from '@/components/problem';
import { PressableRow } from '@/components/row';
import { Screen, Section } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { describeProblem } from '@/content/problems';
import { useColors } from '@/theme/colors';

export default function ShareScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  return id === undefined ? <Redirect href="/history" /> : <ShareReport id={id} />;
}

/** Who sees the report. A new person is added after the preview (SR-14). */
function ShareReport({ id }: { id: string }) {
  const colors = useColors();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const { data: shares, problem, reload } = useLoaded(useCallback(() => api.shares(id), [id]));

  // The person was added on the next screen, so the field is free for another one.
  if (email !== '' && shares?.some((share) => share.email === email.trim().toLowerCase())) {
    setEmail('');
  }

  function confirmClosing(share: Share) {
    Alert.alert('Закрыть доступ?', `${share.email} больше не увидит отчёт.`, [
      { text: 'Отмена', style: 'cancel' },
      { text: 'Закрыть', style: 'destructive', onPress: () => void close(share) },
    ]);
  }

  async function close(share: Share) {
    const result = await api.closeShare(id, share.id);
    if (!result.ok) Alert.alert('Доступ не закрыт', describeProblem(result.code));
    reload();
  }

  return (
    <Screen>
      <AppText>
        В отчёте есть слова другого человека. Делитесь только с тем, кто может ему помочь.
      </AppText>
      <TextField
        label="Почта близкого"
        hint="Близкий увидит отчёт в своём VeriTalk, если эта почта там подтверждена."
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        inputMode="email"
      />
      <Button
        label="Далее"
        disabled={!/^\S+@\S+\.\S+$/.test(email.trim())}
        onPress={() =>
          router.push({ pathname: '/share-preview', params: { id, email: email.trim() } })
        }
      />
      <Button
        kind="secondary"
        icon={ShareNetworkIcon}
        label="Отправить текстом"
        onPress={() => router.push({ pathname: '/share-preview', params: { id } })}
      />
      <Section title="Кто видит отчёт">
        {shares === null &&
          (problem === null ? <Loading /> : <LoadProblem code={problem} onRetry={reload} />)}
        {shares?.length === 0 && <AppText color="textSecondary">Только вы.</AppText>}
        {shares !== null && shares.length > 0 && (
          <RowGroup>
            {shares.map((share) => (
              <PressableRow
                key={share.id}
                icon={UserIcon}
                title={share.email}
                text="Закрыть доступ"
                end={<XIcon size={20} color={colors.textSecondary} />}
                onPress={() => confirmClosing(share)}
              />
            ))}
          </RowGroup>
        )}
      </Section>
    </Screen>
  );
}

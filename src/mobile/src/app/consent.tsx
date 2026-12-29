import { useRouter } from 'expo-router';
import { useState } from 'react';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { RowGroup } from '@/components/card';
import { ContactsRow } from '@/components/contacts-row';
import { ChatCircleTextIcon, LockSimpleIcon, UsersIcon } from '@/components/icons';
import { ProblemText } from '@/components/problem';
import { Row, SwitchRow } from '@/components/row';
import { Screen } from '@/components/screen';
import { HOME } from '@/content/navigation';
import { useSession } from '@/session/session-context';

// After a change of the text raise CONSENT_TEXT_VERSION in src/api/api.ts (FR-2).
export default function ConsentScreen() {
  const router = useRouter();
  const { consents, setConsents } = useSession();
  const [analysis, setAnalysis] = useState(consents.analysis);
  const [storage, setStorage] = useState(consents.storage);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    setProblem(null);
    setBusy(true);
    const result = await setConsents({ analysis, storage });
    setBusy(false);
    if (!result.ok) return setProblem(result.code);
    if (router.canGoBack()) router.back();
    else router.replace(HOME);
  }

  return (
    <Screen
      footer={
        <>
          {problem !== null && <ProblemText code={problem} />}
          <Button
            kind={analysis ? 'primary' : 'secondary'}
            label={analysis ? 'Продолжить' : 'Продолжить без анализа'}
            busy={busy}
            onPress={save}
          />
        </>
      }>
      <AppText variant="title">Что будет с текстом</AppText>
      <RowGroup>
        <Row
          icon={ChatCircleTextIcon}
          title="Что анализируется"
          text="Только текст, который вы отправите. Его проверяет сервер VeriTalk: ищет признаки суицидального риска."
        />
        <Row
          icon={UsersIcon}
          title="Чьи это слова"
          text="В тексте есть слова другого человека. Отправляйте его, только чтобы помочь."
        />
        <Row
          icon={LockSimpleIcon}
          title="Что хранится"
          text="Уровень и отмеченные фразы, на сервере VeriTalk. Полный текст не хранится. Отчёт можно удалить."
        />
      </RowGroup>
      <RowGroup>
        <SwitchRow
          title="Анализ текста"
          text="Нужен для проверки"
          value={analysis}
          onChange={setAnalysis}
        />
        <SwitchRow
          title="Сохранение отчётов"
          text="Необязательно"
          value={storage}
          onChange={setStorage}
        />
      </RowGroup>
      <ContactsRow />
    </Screen>
  );
}

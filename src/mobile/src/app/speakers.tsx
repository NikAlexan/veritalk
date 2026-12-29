import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  findMe,
  markSpeakers,
  namesOf,
  parseDialogue,
  type Utterance,
} from '@/analysis/dialogue';
import { useDraft } from '@/analysis/draft-context';
import { api } from '@/api/config';
import type { Speaker } from '@/api/types';
import { AnalysingConversation } from '@/components/analysing-conversation';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { CallButtons } from '@/components/call-buttons';
import { Card } from '@/components/card';
import { FailedAnalysis } from '@/components/failed-analysis';
import { MessageBubble } from '@/components/message-bubble';
import { PressableScale } from '@/components/pressable-scale';
import { ListScreen, Screen } from '@/components/screen';
import { reportRoute } from '@/content/navigation';
import { useColors } from '@/theme/colors';
import { tick } from '@/theme/haptics';
import { radius, space, TOUCH_TARGET } from '@/theme/layout';

/** The user checks who said each message before the text is sent (FR-27). */
export default function SpeakersScreen() {
  const router = useRouter();
  const { text, showFresh } = useDraft();
  // Read once: the text is cleared when the report is ready, while this screen is still open.
  const [utterances, setUtterances] = useState<Utterance[]>(() => {
    const lines = parseDialogue(text);
    return markSpeakers(lines, findMe(namesOf(lines)));
  });
  const [problem, setProblem] = useState<string | null>(null);
  const [analysing, setAnalysing] = useState(false);
  const request = useRef<AbortController | null>(null);

  // Leaving the screen cancels the analysis, so that its result does not open over another screen.
  useEffect(() => () => request.current?.abort(), []);

  const names = namesOf(utterances);
  const unmarked = utterances.filter(({ speaker }) => speaker === null).length;
  // One answer about the names marks all of these messages.
  const undecided = utterances.some(({ name, speaker }) => name !== null && speaker === null);

  function chooseMe(me: string) {
    tick();
    setUtterances(
      utterances.map((utterance) =>
        utterance.name === null
          ? utterance
          : { ...utterance, speaker: utterance.name === me ? 'user' : 'other' },
      ),
    );
  }

  function mark(index: number, speaker: Speaker) {
    tick();
    setUtterances(utterances.map((item, i) => (i === index ? { ...item, speaker } : item)));
  }

  async function analyse() {
    const marked = utterances.flatMap(({ speaker, text }) =>
      speaker === null ? [] : [{ speaker, text }],
    );
    if (marked.length < utterances.length) return;
    setProblem(null);
    setAnalysing(true);
    const controller = new AbortController();
    request.current = controller;
    const result = await api.analyse(marked, controller.signal);
    if (controller.signal.aborted) return;
    if (!result.ok) {
      setAnalysing(false);
      return setProblem(result.code);
    }
    showFresh({ report: result.data, messages: marked.map(({ text }) => text) });
    // Back from the report leads to the home screen and not to the old text.
    router.dismissAll();
    router.push(reportRoute(result.data.level, {}));
  }

  function cancel() {
    request.current?.abort();
    setAnalysing(false);
  }

  if (analysing) {
    return (
      <Screen footer={<Button kind="secondary" label="Отменить" onPress={cancel} />}>
        <AnalysingConversation />
        <View style={styles.analysing}>
          <AppText variant="heading" accessibilityLiveRegion="polite" style={styles.centered}>
            Ищем признаки в тексте…
          </AppText>
          <AppText color="textSecondary" style={styles.centered}>
            Если человеку угрожает опасность, не ждите результата и позвоните 112.
          </AppText>
        </View>
        <CallButtons support />
      </Screen>
    );
  }

  return (
    <ListScreen
      header={
        <View style={styles.header}>
          {problem !== null && <FailedAnalysis code={problem} />}
          {names.length > 1 && (
            <Card>
              <AppText variant="bodyStrong">Кто из них вы?</AppText>
              <View style={styles.names}>
                {names.map((name) => (
                  <Choice
                    key={name}
                    label={name}
                    selected={utterances.every(
                      (item) => item.name === null || (item.speaker === 'user') === (item.name === name),
                    )}
                    onPress={() => chooseMe(name)}
                  />
                ))}
              </View>
            </Card>
          )}
          {!undecided && (
            <AppText variant="small" color="textSecondary">
              Ваши реплики справа. Нажмите на реплику, чтобы сменить автора.
            </AppText>
          )}
        </View>
      }
      data={utterances}
      renderItem={(utterance, index) => (
        <Message utterance={utterance} onMark={(speaker) => mark(index, speaker)} />
      )}
      footer={
        <Button
          label={
            undecided
              ? 'Выберите, кто из них вы'
              : unmarked === 0
                ? 'Проверить'
                : `Осталось отметить: ${unmarked}`
          }
          disabled={unmarked > 0}
          onPress={analyse}
        />
      }
    />
  );
}

type MessageProps = { utterance: Utterance; onMark: (speaker: Speaker) => void };

function Message({ utterance: { name, text, speaker }, onMark }: MessageProps) {
  if (speaker === null && name !== null) {
    return (
      <MessageBubble mine={false} label={name}>
        {text}
      </MessageBubble>
    );
  }
  if (speaker === null) {
    return (
      <Card>
        <AppText>{text}</AppText>
        <View style={styles.names}>
          <Choice label="Я" onPress={() => onMark('user')} />
          <Choice label="Собеседник" onPress={() => onMark('other')} />
        </View>
      </Card>
    );
  }
  const mine = speaker === 'user';
  const label = mine ? 'Вы' : (name ?? 'Собеседник');
  return (
    <PressableScale
      accessibilityLabel={`${label}: ${text}`}
      accessibilityHint="Сменить автора"
      onPress={() => onMark(mine ? 'other' : 'user')}>
      <MessageBubble mine={mine} label={label}>
        {text}
      </MessageBubble>
    </PressableScale>
  );
}

type ChoiceProps = { label: string; selected?: boolean; onPress: () => void };

function Choice({ label, selected = false, onPress }: ChoiceProps) {
  const colors = useColors();
  return (
    <PressableScale
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.choice, { backgroundColor: selected ? colors.primary : colors.sunken }]}>
      <AppText variant="smallStrong" color={selected ? 'onPrimary' : 'text'}>
        {label}
      </AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: space.lg,
  },
  analysing: {
    gap: space.sm,
    marginBottom: space.sm,
  },
  centered: {
    textAlign: 'center',
  },
  names: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
  },
  choice: {
    minHeight: TOUCH_TARGET,
    justifyContent: 'center',
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
  },
});

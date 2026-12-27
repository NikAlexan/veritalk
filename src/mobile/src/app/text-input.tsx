import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, StyleSheet, Text, TextInput, View } from 'react-native';

import { createReport, isTooShort } from '@/analysis/report';
import { useReport } from '@/analysis/report-context';
import { analyzeText, type AnalyzeResult } from '@/api/analyze';
import { API_URL } from '@/api/config';
import { Button } from '@/components/button';
import { CallButtons } from '@/components/call-buttons';
import { LinkButton } from '@/components/link-button';
import { Notice } from '@/components/notice';
import { Screen } from '@/components/screen';
import { ANALYSIS_FAILED } from '@/content/safety';
import { useColors } from '@/theme/colors';

const PROBLEMS: Record<Exclude<AnalyzeResult['state'], 'ok'> | 'too-short' | 'no-address', string> =
  {
    'too-short': 'Текст слишком короткий: нужны хотя бы две реплики, каждая с новой строки.',
    'no-address': 'Адрес сервера не задан.',
    unreachable: 'Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.',
    rejected: 'Сервер не принял текст. Возможно, он слишком длинный: можно отправить до 20 000 знаков.',
    failed: 'На сервере произошла ошибка. Попробуйте позже.',
  };

export default function TextInputScreen() {
  const colors = useColors();
  const router = useRouter();
  const { setReport } = useReport();
  const [text, setText] = useState('');
  const [problem, setProblem] = useState<keyof typeof PROBLEMS | null>(null);
  const [analysing, setAnalysing] = useState(false);
  const request = useRef<AbortController | null>(null);

  // Leaving the screen cancels the analysis, so that its result does not open over another screen.
  useEffect(() => () => request.current?.abort(), []);

  async function analyse() {
    Keyboard.dismiss();
    setReport(null);
    if (isTooShort(text)) return setProblem('too-short');
    if (API_URL === null) return setProblem('no-address');

    setProblem(null);
    setAnalysing(true);
    const controller = new AbortController();
    request.current = controller;
    const result = await analyzeText(API_URL, text, { signal: controller.signal });
    if (controller.signal.aborted) return;

    setAnalysing(false);
    if (result.state !== 'ok') return setProblem(result.state);
    setReport(createReport(text, result.analysis));
    // At the high level help comes before the report (SR-5).
    router.push(result.analysis.level === 'high' ? '/safe-response' : '/report');
  }

  function cancel() {
    request.current?.abort();
    setAnalysing(false);
  }

  if (analysing) {
    return (
      <Screen>
        <ActivityIndicator size="large" color={colors.accent} style={styles.spinner} />
        <Text accessibilityLiveRegion="polite" style={[styles.text, { color: colors.text }]}>
          Ищем признаки в тексте…
        </Text>
        <Text style={[styles.text, { color: colors.text }]}>
          Если человеку угрожает опасность, не ждите результата и позвоните 112.
        </Text>
        <CallButtons />
        <Button label="Отменить" onPress={cancel} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Notice />
      {problem !== null && (
        <View
          accessibilityRole="alert"
          accessibilityLiveRegion="assertive"
          style={[styles.problem, { backgroundColor: colors.card, borderColor: colors.error }]}>
          <Text style={[styles.text, styles.bold, { color: colors.text }]}>{ANALYSIS_FAILED}</Text>
          <Text style={[styles.text, { color: colors.text }]}>{PROBLEMS[problem]}</Text>
          <CallButtons />
          <LinkButton href="/crisis-contacts" label="Кризисные контакты" />
        </View>
      )}
      <Text style={[styles.text, styles.bold, { color: colors.text }]}>
        Вставьте или введите текст
      </Text>
      <TextInput
        accessibilityLabel="Текст разговора"
        multiline
        value={text}
        onChangeText={setText}
        placeholder={'Я: Как ты?\nИмя: …'}
        placeholderTextColor={colors.textSecondary}
        style={[
          styles.input,
          { backgroundColor: colors.card, borderColor: colors.border, color: colors.text },
        ]}
      />
      <Text style={[styles.hint, { color: colors.textSecondary }]}>
        Каждая реплика с новой строки. Полный текст не хранится.
      </Text>
      <Button label="Проверить" primary disabled={text.trim() === ''} onPress={analyse} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  spinner: {
    marginVertical: 24,
  },
  text: {
    fontSize: 16,
    lineHeight: 24,
  },
  bold: {
    fontWeight: '600',
  },
  hint: {
    fontSize: 14,
    lineHeight: 20,
  },
  problem: {
    padding: 16,
    gap: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  input: {
    height: 200,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 16,
    lineHeight: 24,
    textAlignVertical: 'top',
  },
});

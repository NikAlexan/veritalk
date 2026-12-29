import { StyleSheet, Text, View } from 'react-native';

import { useReport } from '@/analysis/report-context';
import { CallButtons } from '@/components/call-buttons';
import { LinkButton } from '@/components/link-button';
import { Notice } from '@/components/notice';
import { Screen } from '@/components/screen';
import { LEVELS } from '@/content/safety';
import { useColors } from '@/theme/colors';

export default function ReportScreen() {
  const colors = useColors();
  const { report } = useReport();

  if (report === null) {
    return (
      <Screen>
        <Text style={[styles.text, { color: colors.text }]}>Открытого отчёта нет.</Text>
        <LinkButton href="/text-input" label="Проверить разговор" primary />
        <LinkButton href="/crisis-contacts" label="Кризисные контакты" />
      </Screen>
    );
  }

  const level = LEVELS[report.level];
  const card = [styles.card, { backgroundColor: colors.card, borderColor: colors.border }];
  return (
    <Screen>
      <Notice />
      <View style={card}>
        <Text accessibilityRole="header" style={[styles.level, { color: colors.text }]}>
          {level.title}
        </Text>
        <Text style={[styles.text, { color: colors.text }]}>{level.text}</Text>
      </View>
      <CallButtons />
      <LinkButton href="/crisis-contacts" label="Кризисные контакты" />
      {report.quotes.length > 0 && (
        <Text accessibilityRole="header" style={[styles.heading, { color: colors.text }]}>
          Фразы, на которых основан уровень
        </Text>
      )}
      {report.quotes.map(({ before, phrase, after }, index) => (
        <View key={index} style={card}>
          <Text style={[styles.text, { color: colors.text }]}>
            {before}
            <Text style={[styles.phrase, { backgroundColor: colors.highlight }]}>{phrase}</Text>
            {after}
          </Text>
        </View>
      ))}
      <Text style={[styles.hint, { color: colors.textSecondary }]}>
        Отчёт не сохранён и исчезнет, когда вы закроете приложение. Полный текст разговора не
        хранится.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 16,
    gap: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  level: {
    fontSize: 20,
    fontWeight: '700',
  },
  heading: {
    fontSize: 18,
    fontWeight: '700',
    marginTop: 8,
  },
  text: {
    fontSize: 16,
    lineHeight: 24,
  },
  phrase: {
    fontWeight: '700',
  },
  hint: {
    fontSize: 14,
    lineHeight: 20,
  },
});

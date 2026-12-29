import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { api } from '@/api/config';
import { usePages } from '@/api/use-loaded';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { CallButtons } from '@/components/call-buttons';
import { Card, RowGroup } from '@/components/card';
import { ClipboardTextIcon } from '@/components/icons';
import { MarkedWords } from '@/components/marker';
import { Loading, LoadProblem } from '@/components/problem';
import { ReportRow } from '@/components/report-row';
import { Section, TabScreen } from '@/components/screen';
import { Wordmark } from '@/components/wordmark';
import { formatDate } from '@/content/format';
import { reportRoute } from '@/content/navigation';
import { useColors } from '@/theme/colors';
import { radius, space } from '@/theme/layout';

const RECENT = 3;

export default function HomeScreen() {
  const colors = useColors();
  const router = useRouter();
  const { items: reports, problem, refreshing, reload } = usePages(api.reports);

  return (
    <TabScreen refreshing={refreshing} onRefresh={reload}>
      <Wordmark />
      <View style={[styles.hero, { backgroundColor: colors.hero }]}>
        <View accessible accessibilityRole="header" accessibilityLabel="Проверить разговор">
          <AppText variant="display" color="onHero" accessibilityRole="none">
            Проверить
          </AppText>
          <MarkedWords>разговор</MarkedWords>
        </View>
        <Button
          kind="marker"
          label="Добавить текст"
          icon={ClipboardTextIcon}
          onPress={() => router.push('/text-input')}
        />
      </View>

      <Card>
        <AppText variant="heading">Опасность прямо сейчас?</AppText>
        <CallButtons />
      </Card>

      <Section title="Последние отчёты">
        {reports === null &&
          (problem === null ? <Loading /> : <LoadProblem code={problem} onRetry={reload} />)}
        {reports?.length === 0 && <AppText color="textSecondary">Отчётов пока нет.</AppText>}
        {reports !== null && reports.length > 0 && (
          <RowGroup>
            {reports.slice(0, RECENT).map(({ id, level, createdAt }) => (
              <ReportRow
                key={id}
                level={level}
                text={formatDate(createdAt)}
                onPress={() => router.push(reportRoute(level, { id }))}
              />
            ))}
          </RowGroup>
        )}
        {reports !== null && reports.length > RECENT && (
          <Button kind="secondary" label="Вся история" onPress={() => router.navigate('/history')} />
        )}
      </Section>
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  hero: {
    padding: space.xl,
    gap: space.xl,
    borderRadius: radius.xl,
    borderBottomLeftRadius: radius.sm,
  },
});

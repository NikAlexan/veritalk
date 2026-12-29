import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ArrowClockwiseIcon, WarningCircleIcon } from '@/components/icons';
import { describeProblem } from '@/content/problems';
import { useColors } from '@/theme/colors';
import { space } from '@/theme/layout';

/** One line about what went wrong, beside the thing that did not work. */
export function ProblemText({ code }: { code: string }) {
  const colors = useColors();
  return (
    <View accessibilityRole="alert" accessibilityLiveRegion="assertive" style={styles.line}>
      <WarningCircleIcon size={20} color={colors.onDangerSoft} />
      <AppText variant="small" color="onDangerSoft" style={styles.text}>
        {describeProblem(code)}
      </AppText>
    </View>
  );
}

/** In the place of something that could not be loaded. */
export function LoadProblem({ code, onRetry }: { code: string; onRetry: () => void }) {
  return (
    <Card>
      <AppText accessibilityRole="alert">{describeProblem(code)}</AppText>
      <Button kind="secondary" icon={ArrowClockwiseIcon} label="Повторить" onPress={onRetry} />
    </Card>
  );
}

export function Loading() {
  const colors = useColors();
  return (
    <ActivityIndicator
      accessibilityLabel="Загрузка"
      size="large"
      color={colors.text}
      style={styles.loading}
    />
  );
}

const styles = StyleSheet.create({
  line: {
    flexDirection: 'row',
    gap: space.sm,
  },
  text: {
    flex: 1,
  },
  loading: {
    marginVertical: space.xxl,
  },
});

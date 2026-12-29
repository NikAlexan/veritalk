import { StyleSheet, View } from 'react-native';

import type { RiskLevel } from '@/api/types';
import { LEVEL_COLORS } from '@/components/level-panel';
import { PressableRow } from '@/components/row';
import { LEVELS } from '@/content/safety';
import { useColors } from '@/theme/colors';
import { radius, space } from '@/theme/layout';

type ReportRowProps = { level: RiskLevel; text: string; onPress: () => void };

/** A report in a list. */
export function ReportRow({ level, text, onPress }: ReportRowProps) {
  const colors = useColors();
  return (
    <View style={styles.row}>
      <View style={[styles.mark, { backgroundColor: colors[LEVEL_COLORS[level].mark] }]} />
      <View style={styles.content}>
        <PressableRow title={LEVELS[level].title} text={text} onPress={onPress} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: space.lg,
  },
  mark: {
    width: 12,
    height: 12,
    borderRadius: radius.full,
  },
  content: {
    flex: 1,
  },
});

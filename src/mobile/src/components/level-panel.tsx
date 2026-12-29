import { StyleSheet, View } from 'react-native';

import { RISK_LEVELS, type RiskLevel } from '@/api/types';
import { AppText } from '@/components/app-text';
import { LEVELS } from '@/content/safety';
import { useColors, type Colors } from '@/theme/colors';
import { font } from '@/theme/fonts';
import { radius, space } from '@/theme/layout';

export const LEVEL_COLORS: Record<
  RiskLevel,
  { background: keyof Colors; text: keyof Colors; mark: keyof Colors }
> = {
  none: { background: 'card', text: 'text', mark: 'textSecondary' },
  low: { background: 'card', text: 'text', mark: 'text' },
  moderate: { background: 'warningSoft', text: 'onWarningSoft', mark: 'warning' },
  high: { background: 'dangerSoft', text: 'onDangerSoft', mark: 'danger' },
};

/** The level and its place among the four levels. There is no number, because none exists (SR-3). */
export function LevelPanel({ level }: { level: RiskLevel }) {
  const colors = useColors();
  const { background, text, mark } = LEVEL_COLORS[level];
  return (
    <View style={[styles.panel, { backgroundColor: colors[background] }]}>
      <AppText variant="title" color={text}>
        {LEVELS[level].title}
      </AppText>
      <AppText>{LEVELS[level].text}</AppText>
      <View
        accessible
        accessibilityLabel={`${LEVELS[level].title}. Всего четыре уровня: ${RISK_LEVELS.map((id) => LEVELS[id].short.toLowerCase()).join(', ')}.`}
        style={styles.scale}>
        {RISK_LEVELS.map((id) => {
          const current = id === level;
          return (
            <View key={id} style={styles.step}>
              <View
                style={[
                  styles.bar,
                  { backgroundColor: current ? colors[mark] : colors.controlBorder },
                  !current && styles.barOther,
                ]}
              />
              <AppText
                variant="small"
                color={current ? text : 'textSecondary'}
                maxFontSizeMultiplier={1.2}
                numberOfLines={1}
                adjustsFontSizeToFit
                style={[styles.stepLabel, current && styles.stepLabelCurrent]}>
                {LEVELS[id].short}
              </AppText>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    padding: space.xl - space.xs,
    gap: space.sm,
    borderRadius: radius.xl,
  },
  scale: {
    flexDirection: 'row',
    gap: 6,
    marginTop: space.sm,
  },
  // As wide as its label, so that no label is cut on a narrow phone.
  step: {
    flexGrow: 1,
    flexShrink: 1,
    gap: 6,
  },
  bar: {
    height: 8,
    borderRadius: radius.full,
  },
  barOther: {
    opacity: 0.35,
  },
  stepLabel: {
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
  },
  stepLabelCurrent: {
    fontFamily: font.bold,
  },
});

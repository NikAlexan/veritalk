import { StyleSheet, Text, View } from 'react-native';

import { CallButtons } from '@/components/call-buttons';
import { LinkButton } from '@/components/link-button';
import { Screen } from '@/components/screen';
import { FIRST_STEPS, HIGH_RISK_HEADING, OWN_SITUATION } from '@/content/safety';
import { useColors } from '@/theme/colors';

export default function SafeResponseScreen() {
  const colors = useColors();
  return (
    <Screen>
      <Text accessibilityRole="header" style={[styles.heading, { color: colors.text }]}>
        {HIGH_RISK_HEADING}
      </Text>
      <CallButtons />
      <Text style={[styles.text, { color: colors.text }]}>{OWN_SITUATION}</Text>
      <Text accessibilityRole="header" style={[styles.heading, { color: colors.text }]}>
        Что делать
      </Text>
      {FIRST_STEPS.map((step, index) => (
        <View key={step.title}>
          <Text style={[styles.text, styles.bold, { color: colors.text }]}>
            {index + 1}. {step.title}
          </Text>
          <Text style={[styles.text, { color: colors.text }]}>{step.text}</Text>
        </View>
      ))}
      <LinkButton href="/crisis-contacts" label="Кризисные контакты" />
      <LinkButton href="/report" label="Показать отчёт" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: {
    fontSize: 18,
    lineHeight: 26,
    fontWeight: '700',
  },
  text: {
    fontSize: 16,
    lineHeight: 24,
  },
  bold: {
    fontWeight: '600',
  },
});

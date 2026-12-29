import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { CallButtons } from '@/components/call-buttons';
import { Card } from '@/components/card';
import { ContactsRow } from '@/components/contacts-row';
import { Screen, Section } from '@/components/screen';
import { afterHelp } from '@/content/navigation';
import { FIRST_STEPS, HIGH_RISK_HEADING, OWN_SITUATION } from '@/content/safety';
import { useColors } from '@/theme/colors';
import { radius, space } from '@/theme/layout';

export default function SafeResponseScreen() {
  const colors = useColors();
  const router = useRouter();
  const { id, shareId } = useLocalSearchParams<{ id?: string; shareId?: string }>();
  return (
    <Screen
      footer={
        <Button
          kind="secondary"
          label="Показать отчёт"
          onPress={() =>
            router.push(afterHelp({ ...(id && { id }), ...(shareId && { shareId }) }))
          }
        />
      }>
      <AppText variant="heading">{HIGH_RISK_HEADING}</AppText>
      <CallButtons support />
      <Card>
        <AppText>{OWN_SITUATION}</AppText>
      </Card>
      <Section title="Что делать">
        {FIRST_STEPS.map((step, index) => (
          <View key={step.title} style={styles.step}>
            <View style={[styles.number, { backgroundColor: colors.primary }]}>
              <AppText variant="smallStrong" color="onPrimary">
                {index + 1}
              </AppText>
            </View>
            <View style={styles.stepText}>
              <AppText variant="bodyStrong">{step.title}</AppText>
              <AppText>{step.text}</AppText>
            </View>
          </View>
        ))}
      </Section>
      <ContactsRow />
    </Screen>
  );
}

const styles = StyleSheet.create({
  step: {
    flexDirection: 'row',
    gap: space.md,
  },
  number: {
    minWidth: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
  },
  stepText: {
    flex: 1,
    paddingTop: 2,
  },
});

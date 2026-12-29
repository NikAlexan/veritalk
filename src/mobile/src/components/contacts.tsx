import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { openDialler } from '@/components/call-buttons';
import { RowGroup } from '@/components/card';
import { PhoneIcon } from '@/components/icons';
import { PressableScale } from '@/components/pressable-scale';
import { PressableRow, Row } from '@/components/row';
import { Section } from '@/components/screen';
import { CONTACTS_CHECKED, EMERGENCY_CONTACTS, SUPPORT_CONTACTS } from '@/content/safety';
import { useColors } from '@/theme/colors';
import { radius, space } from '@/theme/layout';

/** The confirmed contacts. They are part of the app, so they open without a connection (SR-8). */
export function Contacts() {
  const colors = useColors();
  return (
    <>
      <Section title="Опасность прямо сейчас">
        {EMERGENCY_CONTACTS.map(({ number, label, note }) => (
          <PressableScale
            key={number}
            accessibilityLabel={`Позвонить ${number}. ${label}. ${note}`}
            onPress={() => openDialler(number)}
            style={[styles.emergency, { backgroundColor: colors.danger }]}>
            <View style={styles.emergencyText}>
              <AppText variant="display" color="onDanger" accessibilityRole="none">
                {number}
              </AppText>
              <AppText variant="bodyStrong" color="onDanger">
                {label}
              </AppText>
              <AppText variant="small" color="onDanger">
                {note}
              </AppText>
            </View>
            <PhoneIcon size={32} weight="fill" color={colors.onDanger} />
          </PressableScale>
        ))}
      </Section>
      <Section title="Поддержка">
        {SUPPORT_CONTACTS.map(({ name, note, numbers }) => (
          <RowGroup key={name}>
            <Row title={name} text={note} />
            {numbers.map((number) => (
              <PressableRow
                key={number}
                title={number}
                accessibilityLabel={`Позвонить ${number}. ${name}`}
                onPress={() => openDialler(number)}
                end={<PhoneIcon size={22} weight="fill" color={colors.text} />}
              />
            ))}
          </RowGroup>
        ))}
      </Section>
      <AppText variant="small" color="textSecondary">
        {CONTACTS_CHECKED}
      </AppText>
    </>
  );
}

const styles = StyleSheet.create({
  emergency: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
    paddingHorizontal: space.xl - space.xs,
    paddingVertical: space.lg,
    borderRadius: radius.lg,
  },
  emergencyText: {
    flex: 1,
  },
});

import { Alert, Linking, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { PhoneIcon } from '@/components/icons';
import { PressableScale } from '@/components/pressable-scale';
import { useColors } from '@/theme/colors';
import { radius, space } from '@/theme/layout';

/** Opens the dialler. The user starts the call (SR-10). */
export function openDialler(number: string) {
  Linking.openURL(`tel:${number.replace(/[^+\d]/g, '')}`).catch(() =>
    Alert.alert('Не удалось открыть телефон', `Наберите ${number} вручную.`),
  );
}

type CallButtonProps = { number: string; label: string; emergency?: boolean };

/** Red is only for the numbers that help when life is in danger. */
function CallButton({ number, label, emergency = false }: CallButtonProps) {
  const colors = useColors();
  const text = emergency ? 'onDanger' : 'text';
  return (
    <PressableScale
      accessibilityLabel={`Позвонить ${number}. ${label}`}
      onPress={() => openDialler(number)}
      style={[styles.button, { backgroundColor: emergency ? colors.danger : colors.sunken }]}>
      <View style={styles.number}>
        <PhoneIcon size={20} weight="fill" color={colors[text]} />
        <AppText variant="heading" color={text} accessibilityRole="none">
          {number}
        </AppText>
      </View>
      <AppText variant="small" color={text} style={styles.label}>
        {label}
      </AppText>
    </PressableScale>
  );
}

/** 112 and 103, and the support line 111 where there is room for a third button. */
export function CallButtons({ support = false }: { support?: boolean }) {
  return (
    <View style={styles.row}>
      <CallButton emergency number="112" label={support ? 'Экстренно' : 'Экстренная помощь'} />
      <CallButton emergency number="103" label="Скорая" />
      {support && <CallButton number="111" label="Поддержка" />}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: space.sm,
  },
  button: {
    flex: 1,
    minHeight: 76,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    padding: space.sm,
    borderRadius: radius.md,
  },
  number: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  label: {
    textAlign: 'center',
  },
});

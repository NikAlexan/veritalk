import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { CALL_NUMBERS } from '@/content/safety';
import { useColors } from '@/theme/colors';

/** Opens the dialler. The user starts the call (SR-10). */
function openDialler(number: string) {
  Linking.openURL(`tel:${number}`).catch(() =>
    Alert.alert('Не удалось открыть телефон', `Наберите ${number} вручную.`),
  );
}

export function CallButtons() {
  const colors = useColors();
  return (
    <View style={styles.row}>
      {CALL_NUMBERS.map(({ number, label }) => (
        <Pressable
          key={number}
          accessibilityRole="button"
          accessibilityLabel={`Позвонить ${number}. ${label}`}
          onPress={() => openDialler(number)}
          style={[styles.button, { backgroundColor: colors.accent }]}>
          <Text style={[styles.number, { color: colors.onAccent }]}>{number}</Text>
          <Text style={[styles.label, { color: colors.onAccent }]}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  button: {
    flex: 1,
    minHeight: 72,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
    borderRadius: 12,
  },
  number: {
    fontSize: 24,
    fontWeight: '700',
  },
  label: {
    fontSize: 14,
    textAlign: 'center',
  },
});

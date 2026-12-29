import { StyleSheet, Text } from 'react-native';

import { NOTICE } from '@/content/safety';
import { useColors } from '@/theme/colors';

/** Goes at the top of a screen, where it is visible without scrolling (SR-1). */
export function Notice() {
  const colors = useColors();
  return <Text style={[styles.notice, { color: colors.textSecondary }]}>{NOTICE}</Text>;
}

const styles = StyleSheet.create({
  notice: {
    fontSize: 14,
    lineHeight: 20,
  },
});

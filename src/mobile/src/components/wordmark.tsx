import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { useColors } from '@/theme/colors';
import { radius, space } from '@/theme/layout';

/** The name beside the app icon: a message with one marked line. */
export function Wordmark() {
  const colors = useColors();
  return (
    <View style={styles.wordmark}>
      <View style={[styles.bubble, { backgroundColor: colors.text }]}>
        <View style={[styles.line, { backgroundColor: colors.background }]} />
        <View style={[styles.line, styles.marked, { backgroundColor: colors.marker }]} />
      </View>
      <AppText variant="heading" accessibilityRole="none">
        VeriTalk
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wordmark: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  bubble: {
    width: 30,
    height: 26,
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 7,
    borderRadius: 9,
    borderBottomLeftRadius: 2,
  },
  line: {
    width: 10,
    height: 3,
    borderRadius: radius.full,
  },
  marked: {
    width: 16,
    height: 5,
  },
});

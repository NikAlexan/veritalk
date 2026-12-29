import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { InfoIcon } from '@/components/icons';
import { NOTICE } from '@/content/safety';
import { useColors } from '@/theme/colors';
import { space } from '@/theme/layout';

/** Goes at the top of a screen, where it is visible without scrolling (SR-1). */
export function Notice() {
  const colors = useColors();
  return (
    <View style={styles.notice}>
      <InfoIcon size={20} color={colors.textSecondary} />
      <AppText variant="small" color="textSecondary" style={styles.text}>
        {NOTICE}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: {
    flexDirection: 'row',
    gap: space.sm,
  },
  text: {
    flex: 1,
  },
});

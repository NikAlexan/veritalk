import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import type { Icon } from '@/components/icons';
import { useColors } from '@/theme/colors';
import { radius, space } from '@/theme/layout';

type EmptyStateProps = { icon: Icon; title: string; text?: string; children?: ReactNode };

export function EmptyState({ icon: IconView, title, text, children }: EmptyStateProps) {
  const colors = useColors();
  return (
    <View style={styles.container}>
      <View style={[styles.bubble, { backgroundColor: colors.marker }]}>
        <IconView size={36} color={colors.onMarker} />
      </View>
      <AppText variant="heading" style={styles.text}>
        {title}
      </AppText>
      {text !== undefined && (
        <AppText color="textSecondary" style={styles.text}>
          {text}
        </AppText>
      )}
      <View style={styles.actions}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: space.xxl,
    paddingHorizontal: space.sm,
  },
  bubble: {
    width: 80,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.sm,
    borderRadius: radius.xl,
    borderBottomLeftRadius: radius.sm,
  },
  text: {
    textAlign: 'center',
  },
  actions: {
    alignSelf: 'stretch',
    gap: space.sm,
    marginTop: space.lg,
  },
});

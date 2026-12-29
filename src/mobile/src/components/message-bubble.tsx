import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { useColors } from '@/theme/colors';
import { radius, space } from '@/theme/layout';

type MessageBubbleProps = {
  /** On the right side, like the user's own messages in a chat. */
  mine: boolean;
  label: string | null;
  children: ReactNode;
};

export function MessageBubble({ mine, label, children }: MessageBubbleProps) {
  const colors = useColors();
  return (
    <View style={[styles.message, mine ? styles.mine : styles.other]}>
      {label !== null && (
        <AppText variant="small" color="textSecondary" style={styles.label}>
          {label}
        </AppText>
      )}
      <View
        style={[
          styles.bubble,
          mine ? styles.bubbleMine : styles.bubbleOther,
          { backgroundColor: mine ? colors.sunken : colors.card },
        ]}>
        <AppText>{children}</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  message: {
    maxWidth: '88%',
    gap: space.xs,
  },
  mine: {
    alignSelf: 'flex-end',
    alignItems: 'flex-end',
  },
  other: {
    alignSelf: 'flex-start',
    alignItems: 'flex-start',
  },
  label: {
    paddingHorizontal: space.xs,
  },
  bubble: {
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    borderRadius: radius.lg,
  },
  bubbleMine: {
    borderBottomRightRadius: radius.sm,
  },
  bubbleOther: {
    borderBottomLeftRadius: radius.sm,
  },
});

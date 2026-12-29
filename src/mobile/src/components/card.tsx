import { Children, Fragment, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useColors } from '@/theme/colors';
import { radius, space } from '@/theme/layout';

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const colors = useColors();
  return <View style={[styles.card, { backgroundColor: colors.card }, style]}>{children}</View>;
}

/** A card with rows and a thin line between them. */
export function RowGroup({ children }: { children: ReactNode }) {
  const colors = useColors();
  return (
    <View style={[styles.group, { backgroundColor: colors.card }]}>
      {Children.toArray(children).map((row, index) => (
        <Fragment key={index}>
          {index > 0 && <View style={[styles.line, { backgroundColor: colors.border }]} />}
          {row}
        </Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: space.lg,
    gap: space.md,
    borderRadius: radius.lg,
  },
  group: {
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  line: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: space.lg,
  },
});

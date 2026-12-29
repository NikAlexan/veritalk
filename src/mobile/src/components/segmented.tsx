import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated';

import { AppText } from '@/components/app-text';
import { useColors } from '@/theme/colors';
import { radius } from '@/theme/layout';

type SegmentedProps<Value extends string> = {
  options: { value: Value; label: string }[];
  value: Value;
  onChange: (value: Value) => void;
};

/** A switch between a few views. The plate slides to the chosen one. */
export function Segmented<Value extends string>({
  options,
  value,
  onChange,
}: SegmentedProps<Value>) {
  const colors = useColors();
  const [width, setWidth] = useState(0);
  const step = width / options.length;
  const index = options.findIndex((option) => option.value === value);
  const plate = useAnimatedStyle(() => ({
    transform: [{ translateX: withSpring(index * step, { stiffness: 380, damping: 34 }) }],
  }));
  return (
    <View style={[styles.track, { backgroundColor: colors.card }]}>
      <View
        style={styles.options}
        accessibilityRole="tablist"
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        {width > 0 && (
          <Animated.View
            style={[styles.plate, { width: step, backgroundColor: colors.sunken }, plate]}
          />
        )}
        {options.map((option) => (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: option.value === value }}
            onPress={() => onChange(option.value)}
            style={styles.option}>
            <AppText
              variant="smallStrong"
              color={option.value === value ? 'text' : 'textSecondary'}
              style={styles.label}>
              {option.label}
            </AppText>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    padding: 4,
    borderRadius: radius.md,
  },
  options: {
    flexDirection: 'row',
  },
  plate: {
    ...StyleSheet.absoluteFill,
    right: undefined,
    borderRadius: radius.md - 4,
  },
  option: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    textAlign: 'center',
  },
});

import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { useColors } from '@/theme/colors';
import { radius, space } from '@/theme/layout';

// Widths of the lines in each message. The marker goes over them in this order.
const MESSAGES = [
  { mine: true, lines: [{ position: 0, width: 120 }] },
  { mine: false, lines: [{ position: 1, width: 190 }, { position: 2, width: 130 }] },
  { mine: true, lines: [{ position: 3, width: 150 }] },
  { mine: false, lines: [{ position: 4, width: 170 }] },
];
const LINES = 5;

/** An empty conversation that a marker reads line by line while the server works. */
export function AnalysingConversation() {
  const colors = useColors();
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.set(withRepeat(withTiming(1, { duration: 3600, easing: Easing.linear }), -1));
  }, [progress]);

  return (
    <View
      style={styles.conversation}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      {MESSAGES.map(({ mine, lines }, index) => (
        <View
          key={index}
          style={[
            styles.bubble,
            mine ? styles.mine : styles.other,
            { backgroundColor: colors.card },
          ]}>
          {lines.map(({ position, width }) => (
            <Line key={position} width={width} position={position} progress={progress} />
          ))}
        </View>
      ))}
    </View>
  );
}

type LineProps = { width: number; position: number; progress: SharedValue<number> };

function Line({ width, position, progress }: LineProps) {
  const colors = useColors();
  const stroke = useAnimatedStyle(() => {
    const start = (position / LINES) * 0.8;
    const drawn = interpolate(progress.get(), [start, start + 0.8 / LINES], [0, 1], 'clamp');
    return {
      opacity: interpolate(progress.get(), [0.9, 1], [1, 0], 'clamp'),
      transform: [{ scaleX: drawn }],
    };
  });
  return (
    <View style={[styles.line, { width, backgroundColor: colors.sunken }]}>
      <Animated.View style={[styles.stroke, { backgroundColor: colors.marker }, stroke]} />
    </View>
  );
}

const styles = StyleSheet.create({
  conversation: {
    gap: space.sm,
    paddingVertical: space.md,
  },
  bubble: {
    padding: space.lg,
    gap: space.sm,
    borderRadius: radius.lg,
  },
  mine: {
    alignSelf: 'flex-end',
    borderBottomRightRadius: radius.sm,
  },
  other: {
    alignSelf: 'flex-start',
    borderBottomLeftRadius: radius.sm,
  },
  line: {
    height: 14,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  stroke: {
    flex: 1,
    transformOrigin: 'left',
  },
});

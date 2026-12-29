import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { AppText } from '@/components/app-text';
import { useColors } from '@/theme/colors';
import { radius, space } from '@/theme/layout';

/** Words that a marker is drawn over once, when the screen opens. */
export function MarkedWords({ children }: { children: string }) {
  const colors = useColors();
  const drawn = useSharedValue(0);
  useEffect(() => {
    drawn.set(withDelay(350, withTiming(1, { duration: 550, easing: Easing.out(Easing.cubic) })));
  }, [drawn]);
  const stroke = useAnimatedStyle(() => ({ transform: [{ scaleX: drawn.get() }] }));
  // The dark letters are revealed together with the marker, so they never lie on the dark bubble.
  const letters = useAnimatedStyle(() => ({ opacity: drawn.get() }));
  return (
    <View style={styles.words}>
      <Animated.View style={[styles.stroke, { backgroundColor: colors.marker }, stroke]} />
      <AppText variant="display" color="onHero" accessibilityRole="none">
        {children}
      </AppText>
      <Animated.View
        style={[styles.letters, letters]}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants">
        <AppText variant="display" color="onMarker" accessibilityRole="none">
          {children}
        </AppText>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  words: {
    alignSelf: 'flex-start',
    paddingHorizontal: space.sm,
    marginLeft: -space.sm,
  },
  stroke: {
    ...StyleSheet.absoluteFill,
    borderRadius: radius.sm,
    transformOrigin: 'left',
  },
  letters: {
    ...StyleSheet.absoluteFill,
    paddingHorizontal: space.sm,
  },
});

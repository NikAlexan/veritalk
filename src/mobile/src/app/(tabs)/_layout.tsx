import { Tabs } from 'expo-router/js-tabs';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  ClockCounterClockwiseIcon,
  GearSixIcon,
  HouseIcon,
  LifebuoyIcon,
  type Icon,
} from '@/components/icons';
import { useColors } from '@/theme/colors';
import { font } from '@/theme/fonts';
import { tick } from '@/theme/haptics';
import { radius } from '@/theme/layout';

const TABS: { name: string; title: string; icon: Icon }[] = [
  { name: 'index', title: 'Главная', icon: HouseIcon },
  { name: 'history', title: 'История', icon: ClockCounterClockwiseIcon },
  { name: 'help', title: 'Помощь', icon: LifebuoyIcon },
  { name: 'settings', title: 'Настройки', icon: GearSixIcon },
];

export default function TabsLayout() {
  const colors = useColors();
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs
      screenListeners={{ tabPress: tick }}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.text,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarLabelStyle: styles.label,
        tabBarStyle: {
          height: 72 + bottom,
          paddingTop: 8,
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          borderTopWidth: StyleSheet.hairlineWidth,
          elevation: 0,
        },
      }}>
      {TABS.map(({ name, title, icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarIcon: ({ focused }) => <TabIcon icon={icon} focused={focused} />,
          }}
        />
      ))}
    </Tabs>
  );
}

/** The current tab is marked the way a phrase is marked in a report. */
function TabIcon({ icon: IconView, focused }: { icon: Icon; focused: boolean }) {
  const colors = useColors();
  const mark = useAnimatedStyle(() => ({
    opacity: withTiming(focused ? 1 : 0, { duration: 160 }),
    transform: [{ scaleX: withTiming(focused ? 1 : 0.5, { duration: 220 }) }],
  }));
  return (
    <View style={styles.icon}>
      <Animated.View style={[styles.mark, { backgroundColor: colors.marker }, mark]} />
      {/* The view keeps the icon above the mark. */}
      <View>
        <IconView
          size={24}
          weight={focused ? 'fill' : 'regular'}
          color={focused ? colors.onMarker : colors.textSecondary}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    fontFamily: font.medium,
    fontSize: 12,
    lineHeight: 16,
    marginTop: 4,
  },
  icon: {
    width: 60,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mark: {
    ...StyleSheet.absoluteFill,
    borderRadius: radius.full,
  },
});

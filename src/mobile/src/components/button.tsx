import { ActivityIndicator, StyleSheet, type PressableProps } from 'react-native';

import { AppText } from '@/components/app-text';
import type { Icon } from '@/components/icons';
import { PressableScale } from '@/components/pressable-scale';
import { useColors, type Colors } from '@/theme/colors';
import { tick } from '@/theme/haptics';
import { radius, space } from '@/theme/layout';

type Kind = 'primary' | 'marker' | 'secondary' | 'danger';

type ButtonProps = Pick<PressableProps, 'onPress' | 'disabled' | 'accessibilityHint'> & {
  label: string;
  /** Shows that the action is running. The button cannot be pressed then. */
  busy?: boolean;
  icon?: Icon;
  /** "marker" is the main action on the dark message bubble. */
  kind?: Kind;
};

const COLORS: Record<Kind, { background: keyof Colors; text: keyof Colors }> = {
  primary: { background: 'primary', text: 'onPrimary' },
  marker: { background: 'marker', text: 'onMarker' },
  secondary: { background: 'sunken', text: 'text' },
  danger: { background: 'dangerSoft', text: 'onDangerSoft' },
};

export function Button({
  label,
  icon: IconView,
  kind = 'primary',
  disabled = false,
  busy = false,
  onPress,
  ...props
}: ButtonProps) {
  const colors = useColors();
  const { background, text } = disabled
    ? ({ background: 'sunken', text: 'textSecondary' } as const)
    : COLORS[kind];
  return (
    <PressableScale
      {...props}
      disabled={disabled || busy}
      accessibilityState={{ disabled: Boolean(disabled) || busy, busy }}
      onPress={(event) => {
        if (kind === 'primary' || kind === 'marker') tick();
        onPress?.(event);
      }}
      style={[styles.button, { backgroundColor: colors[background] }]}>
      {busy ? (
        <ActivityIndicator color={colors[text]} />
      ) : (
        IconView && <IconView size={22} weight="bold" color={colors[text]} />
      )}
      <AppText variant="bodyStrong" color={text} style={styles.label}>
        {label}
      </AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    borderRadius: radius.md,
  },
  label: {
    flexShrink: 1,
    textAlign: 'center',
  },
});

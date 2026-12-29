import { Pressable, StyleSheet, Text, type PressableProps } from 'react-native';

import { useColors } from '@/theme/colors';

type ButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  label: string;
  primary?: boolean;
};

export function Button({ label, primary = false, disabled, ...props }: ButtonProps) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      {...props}
      disabled={disabled}
      style={[
        styles.button,
        {
          backgroundColor: primary ? colors.accent : colors.card,
          borderColor: primary ? colors.accent : colors.border,
        },
        disabled && styles.disabled,
      ]}>
      <Text style={[styles.label, { color: primary ? colors.onAccent : colors.text }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  disabled: {
    opacity: 0.5,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
  },
});

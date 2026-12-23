import { Link, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';

import { useColors } from '@/theme/colors';

export type LinkButtonProps = {
  href: Href;
  label: string;
  primary?: boolean;
};

export function LinkButton({ href, label, primary = false }: LinkButtonProps) {
  const colors = useColors();
  return (
    <Link href={href} asChild>
      <Pressable
        accessibilityRole="button"
        style={StyleSheet.flatten([
          styles.button,
          {
            backgroundColor: primary ? colors.accent : colors.card,
            borderColor: primary ? colors.accent : colors.border,
          },
        ])}>
        <Text style={[styles.label, { color: primary ? colors.onAccent : colors.text }]}>
          {label}
        </Text>
      </Pressable>
    </Link>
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
  label: {
    fontSize: 16,
    fontWeight: '600',
  },
});

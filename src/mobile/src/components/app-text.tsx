import { StyleSheet, Text, type TextProps } from 'react-native';

import { useColors, type Colors } from '@/theme/colors';
import { font } from '@/theme/fonts';

type AppTextProps = TextProps & {
  variant?: keyof typeof variants;
  color?: keyof Colors;
};

/** All text in the app goes through this component, so that there are only a few text styles. */
export function AppText({ variant = 'body', color = 'text', style, ...props }: AppTextProps) {
  const colors = useColors();
  return (
    <Text
      accessibilityRole={HEADINGS.includes(variant) ? 'header' : undefined}
      {...props}
      style={[variants[variant], { color: colors[color] }, style]}
    />
  );
}

const variants = StyleSheet.create({
  display: { fontFamily: font.bold, fontSize: 32, lineHeight: 40, letterSpacing: -0.6 },
  title: { fontFamily: font.bold, fontSize: 28, lineHeight: 34, letterSpacing: -0.4 },
  heading: { fontFamily: font.bold, fontSize: 20, lineHeight: 26, letterSpacing: -0.2 },
  body: { fontFamily: font.regular, fontSize: 16, lineHeight: 24 },
  bodyStrong: { fontFamily: font.semibold, fontSize: 16, lineHeight: 24 },
  small: { fontFamily: font.regular, fontSize: 14, lineHeight: 20 },
  smallStrong: { fontFamily: font.semibold, fontSize: 14, lineHeight: 20 },
});

const HEADINGS: (keyof typeof variants)[] = ['display', 'title', 'heading'];

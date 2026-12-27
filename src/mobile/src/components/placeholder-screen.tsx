import { StyleSheet, Text } from 'react-native';

import { LinkButton, type LinkButtonProps } from '@/components/link-button';
import { Screen } from '@/components/screen';
import { useColors } from '@/theme/colors';

type PlaceholderScreenProps = {
  description: string;
  links?: LinkButtonProps[];
};

/** Stands in for a screen that is not built yet, so that the navigation can be tried on a device. */
export function PlaceholderScreen({ description, links = [] }: PlaceholderScreenProps) {
  const colors = useColors();
  return (
    <Screen>
      <Text style={[styles.description, { color: colors.text }]}>{description}</Text>
      <Text style={[styles.note, { color: colors.textSecondary }]}>Экран ещё не готов.</Text>
      {links.map((link) => (
        <LinkButton key={link.label} {...link} />
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  description: {
    fontSize: 16,
    lineHeight: 24,
  },
  note: {
    fontSize: 14,
    marginBottom: 8,
  },
});

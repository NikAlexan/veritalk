import { PlaceholderScreen } from '@/components/placeholder-screen';

export default function SettingsScreen() {
  return (
    <PlaceholderScreen
      description="Язык, согласие и удаление данных."
      links={[
        { href: '/consent', label: 'Согласие' },
      ]}
    />
  );
}

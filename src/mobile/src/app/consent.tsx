import { PlaceholderScreen } from '@/components/placeholder-screen';

export default function ConsentScreen() {
  return (
    <PlaceholderScreen
      description="Что анализируется, что хранится и как отозвать согласие."
      links={[
        { href: '/sign-in', label: 'Продолжить' },
        { href: '/crisis-contacts', label: 'Кризисные контакты' },
      ]}
    />
  );
}

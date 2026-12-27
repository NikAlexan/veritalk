import { PlaceholderScreen } from '@/components/placeholder-screen';

export default function SharedReportScreen() {
  return (
    <PlaceholderScreen
      description="Отчёт, которым с вами поделились."
      links={[
        { href: '/crisis-contacts', label: 'Кризисные контакты' },
      ]}
    />
  );
}

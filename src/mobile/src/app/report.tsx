import { PlaceholderScreen } from '@/components/placeholder-screen';

export default function ReportScreen() {
  return (
    <PlaceholderScreen
      description="Уровень, найденные признаки и фразы, на которых они основаны."
      links={[
        { href: '/crisis-contacts', label: 'Кризисные контакты' },
        { href: '/share', label: 'Поделиться с близким' },
      ]}
    />
  );
}

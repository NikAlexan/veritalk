import { PlaceholderScreen } from '@/components/placeholder-screen';

export default function SafeResponseScreen() {
  return (
    <PlaceholderScreen
      description="При высоком уровне этот экран открывается раньше отчёта: экстренные номера и первые шаги."
      links={[
        { href: '/crisis-contacts', label: 'Кризисные контакты' },
        { href: '/report', label: 'Открыть отчёт' },
      ]}
    />
  );
}

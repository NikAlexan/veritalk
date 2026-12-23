import { PlaceholderScreen } from '@/components/placeholder-screen';

export default function HistoryScreen() {
  return (
    <PlaceholderScreen
      description="Сохранённые отчёты."
      links={[
        { href: '/report', label: 'Пример отчёта' },
      ]}
    />
  );
}

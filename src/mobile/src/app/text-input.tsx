import { PlaceholderScreen } from '@/components/placeholder-screen';

export default function TextInputScreen() {
  return (
    <PlaceholderScreen
      description="Вставка текста разговора и отметка, кто говорит."
      links={[
        { href: '/safe-response', label: 'Пример: высокий уровень' },
        { href: '/report', label: 'Пример: другой уровень' },
      ]}
    />
  );
}

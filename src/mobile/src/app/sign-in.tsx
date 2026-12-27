import { PlaceholderScreen } from '@/components/placeholder-screen';

export default function SignInScreen() {
  return (
    <PlaceholderScreen
      description="Вход в аккаунт."
      links={[
        { href: '/', label: 'На главную' },
        { href: '/crisis-contacts', label: 'Кризисные контакты' },
      ]}
    />
  );
}

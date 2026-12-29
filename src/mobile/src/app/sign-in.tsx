import { useState } from 'react';
import { Keyboard } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { ContactsRow } from '@/components/contacts-row';
import { ProblemText } from '@/components/problem';
import { Screen } from '@/components/screen';
import { Segmented } from '@/components/segmented';
import { TextField } from '@/components/text-field';
import { Wordmark } from '@/components/wordmark';
import { useSession } from '@/session/session-context';

const MODES: { value: 'sign-in' | 'register'; label: string }[] = [
  { value: 'sign-in', label: 'Вход' },
  { value: 'register', label: 'Регистрация' },
];
const MIN_PASSWORD = 10;

export default function SignInScreen() {
  const { signIn, register } = useSession();
  const [mode, setMode] = useState(MODES[0].value);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const isNew = mode === 'register';
  const ready =
    /^\S+@\S+\.\S+$/.test(email.trim()) &&
    (isNew ? password.length >= MIN_PASSWORD : password !== '');

  async function submit() {
    if (!ready || busy) return;
    Keyboard.dismiss();
    setProblem(null);
    setBusy(true);
    const result = isNew
      ? await register(email.trim(), password, name.trim())
      : await signIn(email.trim(), password);
    // After success the root layout replaces this screen.
    setBusy(false);
    if (!result.ok) setProblem(result.code);
  }

  return (
    <Screen header={false}>
      <Wordmark />
      <AppText variant="title">{isNew ? 'Новый аккаунт' : 'Вход'}</AppText>
      <Segmented
        options={MODES}
        value={mode}
        onChange={(next) => {
          if (busy) return;
          setMode(next);
          setProblem(null);
        }}
      />
      {isNew && (
        <TextField
          label="Имя"
          hint="Необязательно. Его увидит близкий, с которым вы поделитесь отчётом."
          value={name}
          onChangeText={setName}
          autoComplete="name"
          maxLength={100}
        />
      )}
      <TextField
        label="Почта"
        value={email}
        onChangeText={setEmail}
        autoComplete="email"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        inputMode="email"
      />
      <TextField
        password
        label="Пароль"
        hint={isNew ? `Не короче ${MIN_PASSWORD} знаков` : undefined}
        value={password}
        onChangeText={setPassword}
        autoComplete={isNew ? 'new-password' : 'current-password'}
        autoCapitalize="none"
        autoCorrect={false}
        onSubmitEditing={submit}
        returnKeyType="go"
      />
      {problem !== null && <ProblemText code={problem} />}
      <Button
        label={isNew ? 'Создать аккаунт' : 'Войти'}
        disabled={!ready}
        busy={busy}
        onPress={submit}
      />
      <ContactsRow />
    </Screen>
  );
}

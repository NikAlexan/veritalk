import { MAX_LENGTH } from '../analysis/dialogue.ts';

const PROBLEMS: Record<string, string> = {
  unreachable: 'Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.',
  unexpected: 'Сервер ответил не так, как ожидалось. Возможно, он устарел.',
  signed_out: 'Сеанс закончился. Войдите ещё раз.',
  rate_limited: 'Слишком много попыток. Подождите немного.',
  not_found: 'Отчёт не найден. Возможно, его удалили.',
  access_closed: 'Доступ к этому отчёту закрыт.',
  // Sign-in
  invalid_credentials: 'Неверная почта или пароль.',
  email_taken: 'Эта почта уже зарегистрирована.',
  validation_error: 'Проверьте введённые данные.',
  // Analysis
  consent_required: 'Нет согласия на анализ. Его можно дать в настройках.',
  text_too_short: 'Нужны хотя бы две реплики, каждая с новой строки.',
  text_too_long: `Текст слишком длинный: можно отправить до ${MAX_LENGTH.toLocaleString('ru')} знаков.`,
  unsupported_language: 'Нужен текст на русском или казахском.',
  analysis_unavailable: 'На сервере произошла ошибка. Попробуйте позже.',
  // Sharing
  already_shared: 'Этот человек уже видит отчёт.',
  cannot_share_with_self: 'Это ваша почта. Укажите почту близкого.',
};

/** What to tell the user about a problem code from the API client. */
export function describeProblem(code: string): string {
  return PROBLEMS[code] ?? 'Не получилось. Попробуйте ещё раз.';
}

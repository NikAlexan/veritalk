import type { ProtectiveType, RiskLevel, RiskType } from '../api/types.ts';

// NOTICE, ANALYSIS_FAILED, HIGH_RISK_HEADING, OWN_SITUATION and the text for "none" are fixed by
// docs/11-safety.md, Section III. Change them there first.

export const NOTICE = 'Это не диагноз. Приложение ищет признаки в тексте и может ошибаться.';

export const ANALYSIS_FAILED =
  'Не удалось проанализировать текст. Если человеку может угрожать опасность, не ждите результата и позвоните 112.';

export const HIGH_RISK_HEADING =
  'В тексте есть признаки высокого риска. Сначала помощь, потом отчёт.';

export const OWN_SITUATION =
  'Если речь о вас, вы не одни. Позвоните 111 или 112 или скажите об этом человеку, которому доверяете.';

// The texts for low, moderate and high come from the prototype and still need a specialist review.
export const LEVELS: Record<RiskLevel, { title: string; short: string; text: string }> = {
  none: {
    title: 'Признаки не найдены',
    short: 'Не найдены',
    text: 'В этом тексте признаки не найдены. Если вы всё равно беспокоитесь, поговорите с человеком или позвоните специалистам.',
  },
  low: {
    title: 'Низкий уровень',
    short: 'Низкий',
    text: 'В тексте есть отдельные признаки. Поговорите с человеком и спросите, что с ним происходит.',
  },
  moderate: {
    title: 'Умеренный уровень',
    short: 'Умеренный',
    text: 'В тексте есть несколько признаков. Поговорите с человеком как можно скорее и предложите вместе обратиться к специалисту.',
  },
  high: {
    title: 'Высокий уровень',
    short: 'Высокий',
    text: 'В тексте есть признаки высокого риска. Не оставляйте человека одного. Если опасность есть прямо сейчас, звоните 112.',
  },
};

// Names of the indicators and factors in docs/12-taxonomy.md, Sections III and IV.
export const INDICATORS: Record<RiskType | ProtectiveType, string> = {
  desire_to_die: 'Желание умереть',
  suicidal_ideation: 'Мысли о самоубийстве',
  preparation: 'План или подготовка',
  past_attempt: 'Попытка в прошлом',
  farewell: 'Прощание',
  acute_crisis: 'Острый кризис',
  hopelessness: 'Безнадёжность',
  burdensomeness: 'Ощущение себя обузой',
  isolation: 'Изоляция',
  reasons_for_living: 'Причины жить',
  help_seeking: 'Готовность принять помощь',
  support: 'Поддержка близких',
};

// docs/11-safety.md, Section IV.
export const FIRST_STEPS = [
  {
    title: 'Опасность прямо сейчас',
    text: 'Не оставляйте человека одного. Позвоните 112 или 103.',
  },
  {
    title: 'Поговорите',
    text: 'Найдите тихое место и скажите, что готовы слушать. Спросите прямо о мыслях о самоубийстве. По данным ВОЗ, такой вопрос не подталкивает к действию и часто снижает тревогу.',
  },
  {
    title: 'Если вы живёте вместе',
    text: 'Проследите, чтобы у человека не было доступа к тому, чем он может себе навредить.',
  },
  {
    title: 'Обратитесь за помощью вместе',
    text: 'Предложите пойти к врачу и сходите вместе с человеком.',
  },
  { title: 'Оставайтесь на связи', text: 'Регулярно звоните, пишите или заходите.' },
];

// Only contacts marked "Confirmed" in docs/11-safety.md, Section V (SR-9).
export const EMERGENCY_CONTACTS = [
  { number: '112', label: 'Экстренная помощь', note: 'Угроза жизни. Бесплатно, круглосуточно.' },
  { number: '103', label: 'Скорая помощь', note: 'Срочно нужен врач. Бесплатно.' },
];

export const SUPPORT_CONTACTS = [
  {
    name: 'Контакт-центр 111',
    note: 'Вопросы семьи, прав женщин и детей, психологическая поддержка. Бесплатно, круглосуточно, на казахском и русском.',
    numbers: ['111'],
  },
  {
    name: 'Центр психического здоровья Алматы',
    note: 'Линия помощи для людей в кризисе. Круглосуточно.',
    numbers: ['+7 (727) 228 87 87', '+7 (708) 983 28 63', '13-03'],
  },
];

export const CONTACTS_CHECKED = 'Номера сверены с официальными сайтами 23 декабря 2026 года.';

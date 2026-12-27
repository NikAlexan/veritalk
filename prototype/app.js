const NOTICE = 'Это не диагноз. Приложение ищет признаки в тексте и может ошибаться.';
const OWN_SITUATION =
  'Если речь о вас, вы не одни. Позвоните 111 или 112 или скажите об этом человеку, которому доверяете.';
const MIN_LINES = 2;
const ANALYSIS_TIME_MS = 1400;
const OPEN_WITHOUT_SIGN_IN = ['consent', 'sign-in', 'crisis-contacts'];

const ICONS = {
  back: '<path d="M15 5l-7 7 7 7"/>',
  home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
  history: '<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>',
  phone: '<path d="M6 4h3l1.5 4.5-2 1.5a11 11 0 0 0 5.5 5.5l1.5-2L20 15v3a2 2 0 0 1-2 2A14 14 0 0 1 4 6a2 2 0 0 1 2-2z"/>',
  settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
};

const TABS = [
  { screen: 'home', label: 'Главная', icon: 'home' },
  { screen: 'history', label: 'История', icon: 'history' },
  { screen: 'crisis-contacts', label: 'Помощь', icon: 'phone' },
  { screen: 'settings', label: 'Настройки', icon: 'settings' },
];

// Extra entries in the side list: states that are not separate screens.
const STATES = [
  { id: 'high', label: 'Высокий уровень: сначала помощь' },
  { id: 'none', label: 'Отчёт: признаки не найдены' },
  { id: 'error', label: 'Ошибка анализа' },
  { id: 'no-consent', label: 'Анализ без согласия' },
  { id: 'from-app', label: 'Текст из другого приложения' },
];

let state;
let analysisTimer;
let toastTimer;

function emptyDraft() {
  return { text: '', speakers: {}, error: false, notExample: false, fromApp: false };
}

function resetState() {
  clearTimeout(analysisTimer);
  state = {
    screen: 'consent',
    previous: null,
    signedIn: false,
    // 'relative' is the account of the person who receives a report.
    role: 'user',
    consent: { analysis: false, storage: false },
    draft: emptyDraft(),
    analysing: false,
    reports: [
      createReport('moderate', '22 декабря, 19:40', ['aigerim']),
      createReport('high', '20 декабря, 23:05'),
      createReport('low', '18 декабря, 12:15'),
      createReport('none', '12 декабря, 20:30'),
    ],
    unsavedReport: null,
    reportId: 'moderate-0',
    helpSeenFor: null,
    helpLeadsTo: 'report',
    recipient: null,
    dialog: null,
  };
}

let reportCounter = 0;

function createReport(exampleId, date, sharedWith = [], speakers = {}) {
  const example = EXAMPLES[exampleId];
  const lines = parseLines(example.lines.join('\n'), speakers);
  return {
    id: `${exampleId}-${date ? 0 : ++reportCounter}`,
    level: example.level,
    date: date || 'Сегодня',
    sharedWith: [...sharedWith],
    findings: example.findings.map((finding) => ({
      type: finding.type,
      phrase: finding.phrase,
      text: lines[finding.line].text,
      speaker: lines[finding.line].speaker,
    })),
  };
}

// "Я:" marks the user, any other name before a colon marks the other person.
// A mark set by hand in `speakers` wins.
function parseLines(text, speakers = {}) {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      const match = line.match(/^([^:]{1,30}):\s*(.+)$/);
      const detected = match ? (match[1].trim().toLowerCase() === 'я' ? 'me' : 'other') : null;
      return { text: match ? match[2] : line, speaker: speakers[index] || detected };
    });
}

function findExample(text) {
  const normalise = (value) => value.split('\n').map((line) => line.trim()).filter(Boolean).join('\n');
  return Object.keys(EXAMPLES).find((id) => EXAMPLES[id].lines.join('\n') === normalise(text));
}

function currentReport() {
  if (state.unsavedReport?.id === state.reportId) return state.unsavedReport;
  return state.reports.find((report) => report.id === state.reportId);
}

function ownReports() {
  return state.role === 'relative' ? [] : state.reports;
}

function sharedReport() {
  return state.reports.find((report) => report.sharedWith.length);
}

function escapeHtml(value) {
  return value.replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]);
}

function plural(count, one, few, many) {
  const lastTwo = count % 100;
  const last = count % 10;
  if (lastTwo >= 11 && lastTwo <= 14) return `${count} ${many}`;
  if (last === 1) return `${count} ${one}`;
  if (last >= 2 && last <= 4) return `${count} ${few}`;
  return `${count} ${many}`;
}

// ---------- Building blocks ----------

function icon(name) {
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
}

function button(label, action, value = '', kind = '', attributes = '') {
  return `<button type="button" class="btn ${kind}" data-action="${action}" data-value="${value}" ${attributes}>${label}</button>`;
}

function topBar(title, backTo) {
  const back = backTo
    ? `<button type="button" class="back" data-action="navigate" data-value="${backTo}" aria-label="Назад">${icon('back')}</button>`
    : '';
  return `<div class="top-bar">${back}<h1 tabindex="-1">${title}</h1></div>`;
}

function tabBar() {
  const tabs = TABS.map(
    (tab) => `
      <button type="button" data-action="navigate" data-value="${tab.screen}" ${state.screen === tab.screen ? 'aria-current="page"' : ''}>
        ${icon(tab.icon)}<span>${tab.label}</span>
      </button>`,
  ).join('');
  return `<nav class="tab-bar" aria-label="Разделы">${tabs}</nav>`;
}

function page({ title, backTo, content, tabs = false }) {
  return `${topBar(title, backTo)}<div class="content">${content}</div>${tabs ? tabBar() : ''}`;
}

function notice() {
  return `<p class="notice">${NOTICE}</p>`;
}

function contactsLink() {
  return button(`${icon('phone')} Кризисные контакты`, 'navigate', 'crisis-contacts', 'secondary');
}

function toggle(key, title, text) {
  return `
    <label class="toggle">
      <span><b>${title}</b><small>${text}</small></span>
      <input type="checkbox" id="consent-${key}" data-consent="${key}" ${state.consent[key] ? 'checked' : ''}>
    </label>`;
}

function levelPanel(level) {
  const steps = Object.entries(LEVELS)
    .map(([id, item]) => `<li ${id === level ? 'aria-current="true"' : ''}>${item.short}</li>`)
    .join('');
  return `
    <section class="level level-${level}">
      <h2>${LEVELS[level].title}</h2>
      <p>${LEVELS[level].text}</p>
      <ol aria-label="Четыре уровня">${steps}</ol>
    </section>`;
}

function highlight(finding) {
  return escapeHtml(finding.text).replace(finding.phrase, `<mark>${finding.phrase}</mark>`);
}

function findingsList(findings, names, title) {
  const items = findings.filter((finding) => names[finding.type]);
  if (!items.length) return '';
  return `
    <section>
      <h2>${title}</h2>
      ${items
        .map(
          (finding) => `
            <div class="finding">
              <h3>${names[finding.type]}</h3>
              <blockquote>${highlight(finding)}</blockquote>
              <small>${finding.speaker === 'me' ? 'Ваши слова' : 'Слова собеседника'}</small>
            </div>`,
        )
        .join('')}
    </section>`;
}

function reportBody(report) {
  return `
    ${findingsList(report.findings, RISK_INDICATORS, 'Признаки риска')}
    ${findingsList(report.findings, PROTECTIVE_FACTORS, 'На что можно опереться')}`;
}

function reportSummary(report) {
  const risks = report.findings.filter((finding) => RISK_INDICATORS[finding.type]).length;
  return risks ? plural(risks, 'признак', 'признака', 'признаков') : 'Фраз в отчёте нет';
}

function reportCard(report) {
  return `
    <button type="button" class="card report-card" data-action="openReport" data-value="${report.id}">
      <span class="dot level-${report.level}"></span>
      <span><b>${LEVELS[report.level].title}</b><small>${report.date} · ${reportSummary(report)}</small></span>
    </button>`;
}

function callButton(number, label) {
  return `
    <button type="button" class="call" data-action="askCall" data-value="${number}">
      <b>${number}</b><span>${label}</span>
    </button>`;
}

function emptyState(text) {
  return `<p class="empty">${text}</p>`;
}

// ---------- Screens ----------

const screens = {
  consent: () =>
    page({
      title: 'Прежде чем начать',
      content: `
        <p class="lead">VeriTalk ищет в тексте разговора признаки суицидального риска и подсказывает, куда обратиться.</p>
        <dl class="facts">
          <dt>Что анализируется</dt>
          <dd>Только текст, который вы сами отправите.</dd>
          <dt>Чьи это слова</dt>
          <dd>В тексте есть слова другого человека. Отправляйте его, только чтобы помочь.</dd>
          <dt>Что хранится</dt>
          <dd>Полный текст не хранится. В сохранённом отчёте остаются уровень, признаки и фразы, на которых они основаны. Отчёт можно удалить.</dd>
        </dl>
        ${toggle('analysis', 'Анализировать отправленный текст', 'Без этого согласия анализ не работает')}
        ${toggle('storage', 'Сохранять отчёты', 'Необязательно. Можно изменить в настройках')}
        ${button('Продолжить', 'acceptConsent', '', '', state.consent.analysis ? '' : 'disabled')}
        ${contactsLink()}`,
    }),

  'sign-in': () =>
    page({
      title: 'Вход',
      backTo: 'consent',
      content: `
        <label class="field">Электронная почта<input type="text" value="primer@example.kz" readonly></label>
        <label class="field">Пароль<input type="text" value="••••••••••" readonly></label>
        <p class="prototype-only">Это макет: поля заполнены для примера, данные не вводятся.</p>
        ${button('Войти', 'signIn')}
        ${button('Создать аккаунт', 'signIn', '', 'plain')}
        <div class="help-box">
          <p>Нужна помощь прямо сейчас? Входить не обязательно.</p>
          ${contactsLink()}
        </div>`,
    }),

  home: () => {
    const shared = state.role === 'relative' && sharedReport();
    return page({
      title: 'VeriTalk',
      tabs: true,
      content: `
        <section class="hero">
          <h2>Беспокоитесь о близком?</h2>
          <p>Отправьте текст разговора. Приложение покажет фразы, на которые стоит обратить внимание.</p>
          ${button('Проверить разговор', 'navigate', 'text-input')}
        </section>
        <section class="help-box">
          <p>Если человеку угрожает опасность, не ждите результата анализа.</p>
          <div class="call-row">${callButton('112', 'Экстренная помощь')}${callButton('103', 'Скорая')}</div>
          ${contactsLink()}
        </section>
        <section>
          <h2>Последние отчёты</h2>
          ${ownReports().slice(0, 2).map(reportCard).join('') || emptyState('Сохранённых отчётов нет.')}
        </section>
        ${
          shared
            ? `<section>
                 <h2>С вами поделились</h2>
                 <button type="button" class="card" data-action="navigate" data-value="shared-report">
                   <b>Отчёт от Армана</b><small>${shared.date}</small>
                 </button>
               </section>`
            : ''
        }`,
    });
  },

  'consent-required': () =>
    page({
      title: 'Нужно согласие',
      backTo: 'home',
      content: `
        <p class="lead">Без вашего согласия приложение не анализирует текст. Ничего не отправлено.</p>
        ${button('Открыть согласие', 'navigate', 'consent')}
        ${contactsLink()}`,
    }),

  analysing: () =>
    page({
      title: 'Анализ',
      content: `
        <div class="progress">
          <div class="spinner"></div>
          <p class="lead" role="status">Ищем признаки в тексте…</p>
          <p>Если человеку угрожает опасность, не ждите результата и позвоните 112.</p>
        </div>
        ${button('Отменить', 'cancelAnalysis', '', 'plain')}
        ${contactsLink()}`,
    }),

  'text-input': () => {
    const { draft } = state;
    const examples = Object.entries(EXAMPLES)
      .map(([id, example]) => `<button type="button" data-action="useExample" data-value="${id}">${example.chip}</button>`)
      .join('');
    return page({
      title: 'Текст разговора',
      backTo: 'home',
      content: `
        ${notice()}
        ${
          draft.error
            ? `<div class="alert" role="alert">
                 <p><b>Не удалось проанализировать текст.</b> Если человеку может угрожать опасность, не ждите результата и позвоните 112.</p>
                 <p>Текст слишком короткий: нужны хотя бы две реплики на русском или казахском.</p>
                 ${contactsLink()}
               </div>`
            : ''
        }
        ${
          draft.notExample
            ? `<div class="alert" role="alert">
                 <p><b>Это макет, он не анализирует настоящие тексты.</b> Текст никуда не отправлен. Выберите один из примеров ниже.</p>
                 <p>Если вы беспокоитесь о реальном человеке, позвоните специалистам.</p>
                 ${contactsLink()}
               </div>`
            : ''
        }
        ${draft.fromApp ? '<p class="info">Текст передан из другого приложения. Проверьте его перед отправкой.</p>' : ''}
        <div class="prototype-only examples">
          <p>Примеры для макета, по уровню результата:</p>
          <div class="chips">${examples}<button type="button" data-action="useExample" data-value="short">Ошибка</button></div>
        </div>
        <label class="field" for="dialogue">Вставьте или введите текст</label>
        <textarea id="dialogue" rows="6" placeholder="Я: Как ты?&#10;Имя: ...">${escapeHtml(draft.text)}</textarea>
        <p class="hint">Каждая реплика с новой строки. Полный текст не хранится.</p>
        <div id="speakers">${speakersList()}</div>
        ${button('Проверить', 'analyse', '', '', `id="analyse" ${draft.text.trim() ? '' : 'disabled'}`)}`,
    });
  },

  'safe-response': () =>
    page({
      title: 'Сначала помощь',
      content: `
        <p class="lead"><b>В тексте есть признаки высокого риска. Сначала помощь, потом отчёт.</b></p>
        <div class="call-row three">
          ${callButton('112', 'Экстренная помощь')}${callButton('103', 'Скорая')}${callButton('111', 'Поддержка')}
        </div>
        <p class="own-situation">${OWN_SITUATION}</p>
        <h2>Что делать</h2>
        <ol class="steps">
          ${FIRST_STEPS.map((step) => `<li><b>${step.title}</b><span>${step.text}</span></li>`).join('')}
        </ol>
        ${contactsLink()}
        ${button('Показать отчёт', 'continueToReport', '', 'plain')}
        ${button('На главную', 'navigate', 'home', 'plain')}`,
    }),

  report: () => {
    const report = currentReport();
    const unsaved = report === state.unsavedReport;
    const actions = unsaved
      ? '<p class="hint">Отчёт не сохранён и исчезнет, когда вы его закроете. Чтобы хранить отчёты и делиться ими, включите сохранение в настройках.</p>'
      : `${button('Поделиться с близким', 'navigate', 'share', 'secondary')}
         ${button('Удалить отчёт', 'openDialog', 'deleteReport', 'danger')}`;
    return page({
      title: 'Отчёт',
      backTo: 'home',
      content: `
        ${notice()}
        ${levelPanel(report.level)}
        ${contactsLink()}
        ${reportBody(report)}
        <p class="hint">${report.date}. Уровень определён по найденным признакам. Полный текст разговора не хранится.</p>
        ${actions}`,
    });
  },

  'crisis-contacts': () => {
    const backTo = !TABS.some((tab) => tab.screen === state.previous) && state.previous;
    return page({
      title: 'Кризисные контакты',
      backTo,
      tabs: state.signedIn,
      content: `
        <p>Доступны без входа, без согласия и без интернета.</p>
        <section>
          <h2>Опасность прямо сейчас</h2>
          ${EMERGENCY_CONTACTS.map(
            (contact) => `
              <div class="contact">
                <div><b>${contact.name}</b><small>${contact.note}</small></div>
                ${callButton(contact.number, 'Позвонить')}
              </div>`,
          ).join('')}
        </section>
        <section>
          <h2>Поддержка</h2>
          ${SUPPORT_CONTACTS.map(
            (contact) => `
              <div class="contact stacked">
                <div><b>${contact.name}</b><small>${contact.note}</small></div>
                <div class="numbers">
                  ${contact.numbers.map((number) => button(number, 'askCall', number, 'secondary', `aria-label="Позвонить ${number}"`)).join('')}
                </div>
              </div>`,
          ).join('')}
        </section>
        <p class="hint">Номера сверены с официальными сайтами 23 декабря 2026 года. Приложение никому не звонит само.</p>`,
    });
  },

  history: () =>
    page({
      title: 'История',
      tabs: true,
      content: `
        <p>Здесь хранятся отчёты, а не разговоры. Любой отчёт можно удалить.</p>
        ${
          ownReports().map(reportCard).join('') ||
          emptyState(
            state.consent.storage
              ? 'Сохранённых отчётов нет.'
              : 'Сохранённых отчётов нет. Сохранение можно включить в настройках.',
          )
        }`,
    }),

  share: () => {
    const report = currentReport();
    const nameOf = (id) => RELATIVES.find((relative) => relative.id === id);
    const available = RELATIVES.filter((relative) => !report.sharedWith.includes(relative.id));
    const recipient = available.find((relative) => relative.id === state.recipient);
    return page({
      title: 'Поделиться с близким',
      backTo: 'report',
      content: `
        <p>В отчёте есть слова другого человека. Делитесь только с тем, кто может ему помочь.</p>
        ${
          report.sharedWith.length
            ? `<section>
                 <h2>Уже видят отчёт</h2>
                 ${report.sharedWith
                   .map(
                     (id) => `
                       <div class="row"><span>${nameOf(id).name}, ${nameOf(id).relation}</span>
                       <button type="button" class="link" data-action="revoke" data-value="${id}">Закрыть доступ</button></div>`,
                   )
                   .join('')}
               </section>`
            : ''
        }
        ${
          available.length
            ? `<fieldset>
                 <legend>Кому отправить</legend>
                 ${available
                   .map(
                     (relative) => `
                       <label class="row"><span>${relative.name}, ${relative.relation}</span>
                       <input type="radio" name="recipient" id="recipient-${relative.id}" value="${relative.id}" ${relative === recipient ? 'checked' : ''}></label>`,
                   )
                   .join('')}
               </fieldset>`
            : ''
        }
        <section class="preview">
          <h2>Что увидит близкий</h2>
          ${notice()}
          ${levelPanel(report.level)}
          ${reportBody(report)}
          <p class="hint">Близкий также увидит кризисные контакты. Полный текст разговора не отправляется.</p>
        </section>
        ${available.length ? button(recipient ? `Отправить: ${recipient.name}` : 'Выберите получателя', 'share', '', '', recipient ? '' : 'disabled') : ''}`,
    });
  },

  'shared-report': () => {
    const report = sharedReport();
    if (!report) {
      return page({
        title: 'Отчёт от близкого',
        backTo: 'home',
        content: `${emptyState('Доступных отчётов нет. Возможно, доступ закрыли.')}${contactsLink()}`,
      });
    }
    return page({
      title: 'Отчёт от близкого',
      backTo: 'home',
      content: `
        ${notice()}
        <p><b>Арман</b> поделился с вами отчётом о разговоре. ${report.date}.</p>
        ${levelPanel(report.level)}
        ${contactsLink()}
        ${reportBody(report)}
        <p class="hint">Поговорите с Арманом о том, как вместе поддержать человека. Отчёт доступен только для просмотра, Арман может закрыть доступ.</p>`,
    });
  },

  settings: () =>
    page({
      title: 'Настройки',
      tabs: true,
      content: `
        <section>
          <h2>Согласие</h2>
          ${toggle('analysis', 'Анализировать отправленный текст', 'Если выключить, новый анализ невозможен')}
          ${toggle('storage', 'Сохранять отчёты', 'Если выключить, новые отчёты не сохраняются')}
          ${button('Прочитать условия', 'navigate', 'consent', 'plain')}
        </section>
        <section>
          <h2>Язык</h2>
          <div class="row"><span>Русский</span><span class="muted">Выбран</span></div>
          <div class="row muted"><span>Қазақша</span><span>В этом макете нет</span></div>
        </section>
        <section>
          <h2>Уведомления</h2>
          <p>В уведомлениях нет темы разговора, уровня и имён. Например: «В VeriTalk есть обновление».</p>
        </section>
        <section>
          <h2>Чего приложение не делает</h2>
          <p>Не читает ваши переписки, не следит за другими людьми и никому не пишет и не звонит само.</p>
        </section>
        <section>
          <h2>Данные</h2>
          ${button('Удалить все отчёты', 'openDialog', 'deleteAll', 'danger', ownReports().length ? '' : 'disabled')}
          ${button('Удалить аккаунт', 'openDialog', 'deleteAccount', 'danger')}
          ${button('Выйти', 'signOut', '', 'plain')}
        </section>`,
    }),
};

function speakersList() {
  const lines = parseLines(state.draft.text, state.draft.speakers);
  if (!lines.length) return '';
  return `
    <h2>Кто говорит</h2>
    ${lines
      .map(
        (line, index) => `
          <div class="utterance ${line.speaker || 'unmarked'}">
            <p>${escapeHtml(line.text)}</p>
            <div class="speaker" role="group" aria-label="Реплика ${index + 1}">
              <button type="button" id="me-${index}" data-action="markMe" data-value="${index}" aria-pressed="${line.speaker === 'me'}">Я</button>
              <button type="button" id="other-${index}" data-action="markOther" data-value="${index}" aria-pressed="${line.speaker === 'other'}">Собеседник</button>
            </div>
          </div>`,
      )
      .join('')}`;
}

// ---------- Dialogs ----------

const dialogs = {
  call: ({ number }) => ({
    title: `Позвонить ${number}?`,
    text: 'В приложении эта кнопка откроет набор номера. Звонок начинаете вы.',
    confirm: `<a class="btn" href="tel:${number.replace(/[^+\d]/g, '')}">Открыть набор номера</a>`,
  }),
  deleteReport: () => ({
    title: 'Удалить отчёт?',
    text: 'Отчёт исчезнет и у близких, с которыми вы им поделились. Отменить это нельзя.',
    confirm: button('Удалить отчёт', 'deleteReport', '', 'danger filled'),
  }),
  deleteAll: () => ({
    title: 'Удалить все отчёты?',
    text: 'Они исчезнут и у близких, с которыми вы ими поделились. Отменить это нельзя.',
    confirm: button('Удалить все отчёты', 'deleteAll', '', 'danger filled'),
  }),
  deleteAccount: () => ({
    title: 'Удалить аккаунт?',
    text: 'Аккаунт, согласие и все отчёты будут удалены. Отменить это нельзя.',
    confirm: button('Удалить аккаунт', 'deleteAccount', '', 'danger filled'),
  }),
};

function overlay() {
  if (!state.dialog) return '';
  const { title, text, confirm } = dialogs[state.dialog.type](state.dialog);
  return `
    <div class="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dialog-title" aria-describedby="dialog-text">
      <h2 id="dialog-title" tabindex="-1">${title}</h2>
      <p id="dialog-text">${text}</p>
      ${confirm}
      ${button('Отмена', 'closeDialog', '', 'plain')}
    </div>`;
}

// ---------- Navigation and safety gates ----------

// Every route goes through here, so no link can skip consent (SR-12)
// or open a high-level report before the safe-response screen (SR-5).
function visibleScreen() {
  const { screen } = state;
  if (!state.signedIn && !OPEN_WITHOUT_SIGN_IN.includes(screen)) return 'sign-in';
  if (screen === 'text-input') {
    if (!state.consent.analysis) return 'consent-required';
    return state.analysing ? 'analysing' : 'text-input';
  }
  if (screen === 'report' || screen === 'share' || screen === 'shared-report') {
    const report = screen === 'shared-report' ? sharedReport() : currentReport();
    if (!report && screen !== 'shared-report') return 'history';
    if (report?.level === 'high' && state.helpSeenFor !== report.id) {
      state.helpLeadsTo = screen;
      return 'safe-response';
    }
  }
  return screen;
}

function render({ newScreen = false } = {}) {
  const focusedId = document.activeElement?.id;
  const shown = visibleScreen();
  const container = document.getElementById('screen');
  const scrollTop = container.querySelector('.content')?.scrollTop || 0;

  container.innerHTML = screens[shown]();
  container.inert = Boolean(state.dialog);
  document.getElementById('overlay').innerHTML = overlay();
  document.getElementById('sidebar').innerHTML = sidebar(shown);
  document.getElementById('notes').innerHTML = notes(shown);

  if (!newScreen) container.querySelector('.content').scrollTop = scrollTop;
  const focusTarget = state.dialog
    ? document.getElementById('dialog-title')
    : (!newScreen && focusedId && document.getElementById(focusedId)) || container.querySelector('h1');
  focusTarget.focus({ preventScroll: true });
}

function navigate(screen) {
  clearTimeout(analysisTimer);
  state.analysing = false;
  state.dialog = null;
  if (screen !== state.screen) state.previous = state.screen;
  // Leaving a report means the help screen opens again next time.
  if (!['report', 'share', 'shared-report', 'crisis-contacts'].includes(screen)) {
    state.helpSeenFor = null;
    state.unsavedReport = null;
  }
  state.screen = screen;
  if (location.hash !== `#${screen}`) history.pushState(null, '', `#${screen}`);
  render({ newScreen: true });
}

function showToast(message) {
  const toast = document.getElementById('toast');
  clearTimeout(toastTimer);
  toast.textContent = message;
  toastTimer = setTimeout(() => (toast.textContent = ''), 2500);
}

function openExample(id) {
  const report = createReport(id, '', [], state.draft.speakers);
  if (state.consent.storage) state.reports.unshift(report);
  else state.unsavedReport = report;
  state.reportId = report.id;
  state.draft = emptyDraft();
  state.role = 'user';
  state.helpSeenFor = null;
  navigate('report');
}

const actions = {
  navigate,

  acceptConsent: () => {
    if (!state.signedIn) navigate('sign-in');
    else navigate(state.previous === 'text-input' ? 'text-input' : 'home');
  },

  signIn: () => {
    state.signedIn = true;
    navigate('home');
  },

  signOut: () => {
    state.signedIn = false;
    navigate('sign-in');
  },

  useExample: (id) => {
    state.draft = { ...emptyDraft(), text: id === 'short' ? TOO_SHORT_EXAMPLE : EXAMPLES[id].lines.join('\n') };
    render();
  },

  markMe: (index) => {
    state.draft.speakers[index] = 'me';
    render();
  },

  markOther: (index) => {
    state.draft.speakers[index] = 'other';
    render();
  },

  analyse: () => {
    const { draft } = state;
    const example = findExample(draft.text);
    draft.error = parseLines(draft.text).length < MIN_LINES;
    draft.notExample = !draft.error && !example;
    if (!example) {
      render();
      document.querySelector('.content').scrollTop = 0;
      return;
    }
    state.analysing = true;
    render({ newScreen: true });
    analysisTimer = setTimeout(() => openExample(example), ANALYSIS_TIME_MS);
  },

  cancelAnalysis: () => {
    clearTimeout(analysisTimer);
    state.analysing = false;
    render({ newScreen: true });
    showToast('Анализ отменён');
  },

  openReport: (id) => {
    state.reportId = id;
    state.recipient = null;
    navigate('report');
  },

  continueToReport: () => {
    const target = state.helpLeadsTo;
    state.helpSeenFor = (target === 'shared-report' ? sharedReport() : currentReport()).id;
    navigate(target);
  },

  share: () => {
    const relative = RELATIVES.find((item) => item.id === state.recipient);
    currentReport().sharedWith.push(relative.id);
    state.recipient = null;
    render();
    showToast(`Отчёт отправлен: ${relative.name}`);
  },

  revoke: (id) => {
    const report = currentReport();
    report.sharedWith = report.sharedWith.filter((item) => item !== id);
    render();
    showToast('Доступ закрыт');
  },

  askCall: (number) => {
    state.dialog = { type: 'call', number };
    render();
  },

  openDialog: (type) => {
    state.dialog = { type };
    render();
  },

  closeDialog: () => {
    state.dialog = null;
    render();
  },

  deleteReport: () => {
    state.reports = state.reports.filter((report) => report.id !== state.reportId);
    navigate('history');
    showToast('Отчёт удалён');
  },

  deleteAll: () => {
    state.reports = [];
    navigate('settings');
    showToast('Все отчёты удалены');
  },

  deleteAccount: () => {
    resetState();
    state.reports = [];
    navigate('consent');
    showToast('Аккаунт удалён');
  },

  reset: () => {
    resetState();
    navigate('consent');
  },

  // The side list opens a screen directly. It signs in but never gives consent.
  jump: (screen) => {
    closeMenu();
    if (screen !== 'consent' && screen !== 'sign-in') state.signedIn = true;
    state.role = screen === 'shared-report' ? 'relative' : 'user';
    state.screen = null;
    state.helpSeenFor = null;
    if (screen === 'safe-response') return actions.showState('high');
    if (screen === 'report' || screen === 'share') {
      state.reportId = 'moderate-0';
      if (!currentReport()) state.reports.unshift(createReport('moderate', '22 декабря, 19:40', ['aigerim']));
    }
    navigate(screen);
  },

  showState: (id) => {
    closeMenu();
    state.signedIn = true;
    state.role = 'user';
    if (id === 'high' || id === 'none') {
      state.reportId = `${id}-0`;
      if (!currentReport()) state.reports.unshift(createReport(id, id === 'high' ? '20 декабря, 23:05' : '12 декабря, 20:30'));
      state.helpSeenFor = null;
      return navigate('report');
    }
    state.consent.analysis = id !== 'no-consent';
    state.draft = emptyDraft();
    if (id === 'error') Object.assign(state.draft, { text: TOO_SHORT_EXAMPLE, error: true });
    if (id === 'from-app') Object.assign(state.draft, { text: EXAMPLES.moderate.lines.join('\n'), fromApp: true });
    navigate('text-input');
  },
};

// ---------- Panels around the phone ----------

function sidebar(shown) {
  const screenButtons = Object.entries(SCREENS)
    .map(
      ([id, screen]) => `
        <li><button type="button" data-action="jump" data-value="${id}" ${shown === id ? 'aria-current="page"' : ''}>${screen.title}</button></li>`,
    )
    .join('');
  const stateButtons = STATES.map(
    (item) => `<li><button type="button" data-action="showState" data-value="${item.id}">${item.label}</button></li>`,
  ).join('');
  return `
    <h2>Прототип VeriTalk</h2>
    <p>Кликабельный макет. Разговоры и имена придуманы, модели внутри нет.</p>
    <p class="real-help">Нужна реальная помощь? Звоните 112 или 111.</p>
    <h3>11 экранов</h3>
    <ol>${screenButtons}</ol>
    <h3>Состояния</h3>
    <ul>${stateButtons}</ul>
    <button type="button" class="reset" data-action="reset">Начать сначала</button>`;
}

function notes(shown) {
  const id = { 'consent-required': 'text-input', analysing: 'text-input' }[shown] || shown;
  const number = Object.keys(SCREENS).indexOf(id) + 1;
  return `
    <h2>${number}. ${SCREENS[id].title}</h2>
    <p>${SCREENS[id].about}</p>
    <p class="rules">Правила безопасности: ${SCREENS[id].rules.replaceAll('-', '\u2011')}</p>`;
}

function closeMenu() {
  document.body.classList.remove('menu-open');
  document.getElementById('menu-button').setAttribute('aria-expanded', 'false');
}

// ---------- Events ----------

document.addEventListener('click', (event) => {
  const target = event.target.closest('[data-action]');
  if (target) actions[target.dataset.action](target.dataset.value);
});

document.addEventListener('input', (event) => {
  if (event.target.id !== 'dialogue') return;
  // Only the parts below the text change, so typing keeps the cursor in place.
  state.draft.text = event.target.value;
  state.draft.speakers = {};
  document.getElementById('speakers').innerHTML = speakersList();
  document.getElementById('analyse').disabled = !state.draft.text.trim();
});

document.addEventListener('change', (event) => {
  const { consent } = event.target.dataset;
  if (consent) state.consent[consent] = event.target.checked;
  else if (event.target.name === 'recipient') state.recipient = event.target.value;
  else return;
  render();
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && state.dialog) actions.closeDialog();
});

document.getElementById('menu-button').addEventListener('click', (event) => {
  const open = document.body.classList.toggle('menu-open');
  event.currentTarget.setAttribute('aria-expanded', String(open));
});

// A link can open a screen (#report) or a state (#high).
function openFromAddress() {
  const id = location.hash.slice(1);
  if (SCREENS[id]) actions.jump(id);
  else if (STATES.some((item) => item.id === id)) actions.showState(id);
  else navigate('consent');
}

window.addEventListener('popstate', () => {
  const id = location.hash.slice(1);
  if (SCREENS[id]) navigate(id);
});

resetState();
openFromAddress();

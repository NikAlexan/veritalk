import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  findMe,
  lengthOf,
  markSpeakers,
  MAX_LENGTH,
  MAX_LINES,
  namesOf,
  parseDialogue,
  takeLast,
  toText,
} from '../src/analysis/dialogue.ts';

const line = (name: string | null, text: string) => ({ name, text });
const speakers = (text: string, me?: string) => {
  const lines = parseDialogue(text);
  return markSpeakers(lines, me ?? findMe(namesOf(lines))).map(({ speaker }) => speaker);
};

test('names before a colon become speakers and leave the text', () => {
  assert.deepEqual(parseDialogue('Я: Как ты?\n\n Әлия Серікқызы: Шаршадым.\n'), [
    line('Я', 'Как ты?'),
    line('Әлия Серікқызы', 'Шаршадым.'),
  ]);
  assert.deepEqual(speakers('Я: Как ты?\nТимур: Устал.'), ['user', 'other']);
  assert.deepEqual(speakers('Мен: Қалайсың?\nТимур: Шаршадым.'), ['user', 'other']);
});

test('a colon inside a message is not taken for a name', () => {
  for (const text of ['Одно скажу: устал', 'Встретимся в 10:30', 'https://example.com', 'Вот:']) {
    assert.deepEqual(parseDialogue(text), [line(null, text)]);
  }
});

test('an unusual name counts when it comes back', () => {
  const text = 'мама: Ты где?\n+7 701 000 00 00: Дома\nмама: Хорошо\n+7 701 000 00 00: Да';
  assert.deepEqual(namesOf(parseDialogue(text)), ['мама', '+7 701 000 00 00']);
});

test('messages without a clear speaker stay unmarked until the user decides', () => {
  assert.deepEqual(speakers('Как ты?\nУстал.'), [null, null]);
  assert.deepEqual(speakers('Данияр: Как ты?\nТимур: Устал.'), [null, null]);
  assert.deepEqual(speakers('Данияр: Как ты?\nТимур: Устал.', 'Данияр'), ['user', 'other']);
  assert.deepEqual(speakers('Как ты?\nТимур: Устал.'), [null, 'other']);
});

test('a WhatsApp export is read without dates, system messages and photos', () => {
  const android = [
    '22.12.2026, 19:38 - Сообщения и звонки защищены сквозным шифрованием.',
    '22.12.2026, 19:40 - Данияр: Как ты?',
    '22.12.2026, 19:41 - Тимур: Устал.',
    'Очень: правда',
    '22.12.2026, 19:42 - Тимур: <Без медиафайлов>',
    '22.12.2026, 19:43 - Тимур: Не звони <Сообщение изменено>',
  ].join('\r\n');
  const expected = [
    line('Данияр', 'Как ты?'),
    line('Тимур', 'Устал. Очень: правда'),
    line('Тимур', 'Не звони'),
  ];
  assert.deepEqual(parseDialogue(android), expected);
  assert.deepEqual(parseDialogue(toText(expected)), expected);
  assert.deepEqual(parseDialogue('[22.12.2026, 19:40:11] Тимур: Привет\n[22.12.2026, 19:41:02] Данияр: Салем'), [
    line('Тимур', 'Привет'),
    line('Данияр', 'Салем'),
  ]);
});

test('messages copied from Telegram keep their names', () => {
  assert.deepEqual(parseDialogue('Тимур, [22.12.2026 19:40]\nПривет\nТы где?\n\nДанияр, [22.12.2026 19:41]\nДома'), [
    line('Тимур', 'Привет Ты где?'),
    line('Данияр', 'Дома'),
  ]);
});

test('a long chat is cut to its newest messages', () => {
  const long = Array.from({ length: 300 }, (_, index) => line('Я', `${index}`.padEnd(100, '.')));
  const kept = takeLast(long);
  assert.equal(lengthOf(kept), MAX_LENGTH);
  assert.equal(kept.at(-1), long.at(-1));
  assert.equal(takeLast(Array.from({ length: 900 }, () => line(null, 'а'))).length, MAX_LINES);
  assert.deepEqual(takeLast([line(null, 'а'.repeat(MAX_LENGTH + 1))]), []);
});

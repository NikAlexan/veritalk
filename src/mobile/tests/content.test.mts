import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { ReportContent } from '../src/api/types.ts';
import { formatDate, plural } from '../src/content/format.ts';
import { NOTICE } from '../src/content/safety.ts';
import { shareText } from '../src/content/share-text.ts';

test('the message for a relative has the notice, the level, the phrases and the numbers', () => {
  const content: ReportContent = {
    level: 'high',
    languages: ['ru'],
    risks: [
      {
        type: 'farewell',
        speaker: 'other',
        phrase: 'Прощай',
        unclear: false,
        recent: false,
        position: null,
      },
    ],
    protective: [],
    createdAt: 0,
  };
  const text = shareText(content);
  assert.ok(text.includes(NOTICE));
  assert.match(text, /Высокий уровень/);
  assert.match(text, /• Прощание: «Прощай»/);
  assert.match(text, /112 или 103/);
  assert.doesNotMatch(text, /опереться/);
});

test('dates and counts are written in Russian', () => {
  const now = new Date(2026, 11, 29).getTime();
  assert.equal(formatDate(new Date(2026, 11, 22, 9, 5).getTime(), now), '22 декабря, 09:05');
  assert.equal(formatDate(new Date(2025, 0, 1, 23, 40).getTime(), now), '1 января 2025, 23:40');
  assert.deepEqual(
    [1, 3, 5, 11, 21].map((count) => plural(count, 'фраза', 'фразы', 'фраз')),
    ['1 фраза', '3 фразы', '5 фраз', '11 фраз', '21 фраза'],
  );
});

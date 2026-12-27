/// <reference types="node" />

import assert from 'node:assert/strict';
import { createServer, type RequestListener } from 'node:http';
import type { AddressInfo } from 'node:net';
import { test } from 'node:test';

import { createReport, isTooShort } from '../src/analysis/report.ts';
import { analyzeText } from '../src/api/analyze.ts';

async function withServer(listener: RequestListener, run: (url: string) => Promise<void>) {
  const server = createServer(listener);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    await run(`http://127.0.0.1:${(server.address() as AddressInfo).port}`);
  } finally {
    server.closeAllConnections();
    server.close();
  }
}

test('the text is sent as JSON and the level and phrases are read from the answer', async () => {
  let received = '';
  await withServer(
    async (request, response) => {
      for await (const chunk of request.setEncoding('utf8')) received += chunk;
      received = `${request.method} ${request.url} ${request.headers['content-type']} ${received}`;
      response.end(
        '{"risk_level":"high","evidence":[{"phrase":"не хочу жить"}],"model_version":"fake-1"}',
      );
    },
    async (url) =>
      assert.deepEqual(await analyzeText(url, 'Я не хочу жить'), {
        state: 'ok',
        analysis: { level: 'high', phrases: ['не хочу жить'] },
      }),
  );
  assert.equal(received, 'POST /analyze application/json {"text":"Я не хочу жить"}');
});

test('HTTP errors give no level', async () => {
  for (const [status, state] of [
    [422, 'rejected'],
    [500, 'failed'],
    [503, 'failed'],
  ] as const) {
    await withServer(
      (_, response) => {
        response.statusCode = status;
        response.end('{"risk_level":"none","evidence":[]}');
      },
      async (url) => assert.deepEqual(await analyzeText(url, 'текст'), { state }),
    );
  }
});

test('an answer that is not understood never becomes a level', async () => {
  for (const body of [
    '<html></html>',
    'null',
    '{}',
    '{"risk_level":"none"}',
    '{"risk_level":"severe","evidence":[]}',
    '{"risk_level":"high","evidence":[null]}',
    '{"risk_level":"high","evidence":[{"text":"не хочу жить"}]}',
  ]) {
    await withServer(
      (_, response) => response.end(body),
      async (url) => assert.deepEqual(await analyzeText(url, 'текст'), { state: 'failed' }, body),
    );
  }
});

test('a server that is slow, closed or cancelled is unreachable', async () => {
  let closedUrl = '';
  await withServer(
    () => {},
    async (url) => {
      closedUrl = url;
      assert.deepEqual(await analyzeText(url, 'текст', { timeoutMs: 50 }), { state: 'unreachable' });
      const controller = new AbortController();
      setTimeout(() => controller.abort(), 50);
      assert.deepEqual(await analyzeText(url, 'текст', { signal: controller.signal }), {
        state: 'unreachable',
      });
    },
  );
  assert.deepEqual(await analyzeText(closedUrl, 'текст'), { state: 'unreachable' });
});

test('the report quotes only the lines with supporting phrases', () => {
  const text = 'Я: Как ты?\n  Тимур: Шаршадым. Я больше не хочу жить.  \nЯ: Еду.';
  assert.deepEqual(createReport(text, { level: 'high', phrases: ['не хочу жить'] }), {
    level: 'high',
    quotes: [{ before: 'Тимур: Шаршадым. Я больше ', phrase: 'не хочу жить', after: '.' }],
  });
});

test('a phrase is matched as whole words', () => {
  const text = 'Я: Когда ты думаешь о смерти?\nТимур: да, часто';
  assert.deepEqual(createReport(text, { level: 'high', phrases: ['да'] }).quotes, [
    { before: 'Тимур: ', phrase: 'да', after: ', часто' },
  ]);
});

test('a phrase that is repeated or not found is shown without a line', () => {
  const text = 'Тимур: да, я дома\nЯ: Ты думаешь о смерти?\nТимур: да';
  for (const phrase of ['да', 'нет в тексте']) {
    assert.deepEqual(createReport(text, { level: 'high', phrases: [phrase] }).quotes, [
      { before: '', phrase, after: '' },
    ]);
  }
});

test('one line is too short for an analysis', () => {
  assert.equal(isTooShort('Тимур: Привет\n  \n'), true);
  assert.equal(isTooShort('Я: Как ты?\nТимур: Устал'), false);
});

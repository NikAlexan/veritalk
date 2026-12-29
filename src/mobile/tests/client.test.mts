import assert from 'node:assert/strict';
import type { IncomingMessage } from 'node:http';
import { test } from 'node:test';

import { createApi } from '../src/api/api.ts';
import type { AuthSession } from '../src/api/types.ts';
import { withServer } from './helpers.mts';

const user = {
  id: 'u',
  email: 'a@example.com',
  email_verified: false,
  display_name: null,
  created_at: '2026-12-29T06:05:55.451700Z',
};
const session = (number: number) =>
  JSON.stringify({ access_token: `access-${number}`, refresh_token: `refresh-${number}`, user });
const report = {
  id: 'r1',
  saved: true,
  level: 'high',
  languages: ['ru', 'kk'],
  risk_indicators: [
    {
      type: 'desire_to_die',
      speaker: 'other',
      phrase: 'не хочу жить',
      unclear: false,
      position: { utterance: 1, start: 0, end: 12 },
    },
  ],
  protective_factors: [],
  model_version: 'keywords-1',
  taxonomy_version: '1.0',
  created_at: '2026-12-29T06:05:55.524461Z',
};
const utterances = [
  { speaker: 'user' as const, text: 'Как ты?' },
  { speaker: 'other' as const, text: 'не хочу жить' },
];

async function read(request: IncomingMessage) {
  let body = '';
  for await (const chunk of request.setEncoding('utf8')) body += chunk;
  return body;
}

/** An API that is signed in and remembers what it was told to store. */
function signedIn(url: string) {
  const api = createApi(url);
  const stored: (AuthSession | null)[] = [];
  api.client.onSession = async (next) => void stored.push(next);
  api.client.restore('refresh-0');
  return { api, stored };
}

test('an analysis sends the speaker marks and gives a checked report', async () => {
  let sent = '';
  await withServer(
    async (request, response) => {
      const body = await read(request);
      if (request.url === '/v0/auth/refresh') return void response.end(session(1));
      sent = `${request.method} ${request.url} ${request.headers.authorization} ${body}`;
      response.end(JSON.stringify(report));
    },
    async (url) => {
      const result = await signedIn(url).api.analyse(utterances, new AbortController().signal);
      assert.ok(result.ok);
      assert.equal(result.data.level, 'high');
      assert.deepEqual(result.data.risks[0].position, { utterance: 1, start: 0, end: 12 });
      assert.equal(result.data.createdAt, Date.UTC(2026, 11, 29, 6, 5, 55, 524));
    },
  );
  assert.equal(sent, `POST /v0/analyses Bearer access-1 ${JSON.stringify({ utterances })}`);
});

test('an answer that is not understood never becomes a level', async () => {
  const wrong = [
    '<html></html>',
    'null',
    JSON.stringify({ ...report, level: 'safe' }),
    JSON.stringify({ ...report, level: undefined }),
    JSON.stringify({ ...report, risk_indicators: null }),
    JSON.stringify({ ...report, risk_indicators: [{ ...report.risk_indicators[0], type: 'new' }] }),
  ];
  for (const body of wrong) {
    await withServer(
      (request, response) =>
        void response.end(request.url === '/v0/auth/refresh' ? session(1) : body),
      async (url) =>
        assert.deepEqual(
          await signedIn(url).api.analyse(utterances, new AbortController().signal),
          { ok: false, code: 'unexpected' },
        ),
    );
  }
});

test('requests at the same time use one renewal, and an expired token is renewed', async () => {
  let renewals = 0;
  await withServer(
    async (request, response) => {
      const body = await read(request);
      if (request.url === '/v0/auth/refresh') {
        assert.equal(body, `{"refresh_token":"refresh-${renewals}"}`);
        renewals += 1;
        return void response.end(session(renewals));
      }
      // The first token has expired by the time of the first real request.
      if (request.headers.authorization !== 'Bearer access-2') {
        response.statusCode = 401;
        return void response.end('{"code":"unauthorized"}');
      }
      response.end('{"items":[],"next_cursor":null}');
    },
    async (url) => {
      const { api, stored } = signedIn(url);
      const results = await Promise.all([api.reports(null), api.reports(null), api.sharedReports(null)]);
      assert.ok(results.every((result) => result.ok));
      assert.equal(renewals, 2);
      assert.equal(stored.at(-1)?.refreshToken, 'refresh-2');
    },
  );
});

test('a rejected refresh token ends the session, a lost connection does not', async () => {
  await withServer(
    (_, response) => {
      response.statusCode = 401;
      response.end('{"code":"invalid_refresh_token"}');
    },
    async (url) => {
      const { api, stored } = signedIn(url);
      assert.deepEqual(await api.reports(null), { ok: false, code: 'signed_out' });
      assert.deepEqual(stored, [null]);
    },
  );
  const { api, stored } = signedIn('http://127.0.0.1:9');
  assert.deepEqual(await api.reports(null), { ok: false, code: 'unreachable' });
  assert.deepEqual(stored, []);
});

test('the code of a problem is passed on, and a cancelled request says so', async () => {
  await withServer(
    (request, response) => {
      if (request.url === '/v0/auth/sign-in') {
        response.statusCode = 401;
        return void response.end('{"code":"invalid_credentials"}');
      }
      if (request.url === '/v0/auth/refresh') return void response.end(session(1));
      // The analysis never answers.
    },
    async (url) => {
      const { api } = signedIn(url);
      assert.deepEqual(await api.signIn('a@example.com', 'x'), {
        ok: false,
        code: 'invalid_credentials',
      });
      const controller = new AbortController();
      setTimeout(() => controller.abort(), 100);
      assert.deepEqual(await api.analyse(utterances, controller.signal), {
        ok: false,
        code: 'cancelled',
      });
    },
  );
});

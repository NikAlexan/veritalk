/// <reference types="node" />

import assert from 'node:assert/strict';
import { createServer, type RequestListener } from 'node:http';
import type { AddressInfo } from 'node:net';
import { test } from 'node:test';

import { resolveBaseUrl } from '../src/api/base-url.ts';
import { checkHealth } from '../src/api/health.ts';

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

test('a healthy server is ok', async () => {
  await withServer(
    (request, response) => {
      response.statusCode = request.url === '/health' ? 200 : 404;
      response.end('{"status":"ok"}');
    },
    async (url) => assert.deepEqual(await checkHealth(url), { state: 'ok' }),
  );
});

test('an HTTP error is reported with its status', async () => {
  await withServer(
    (_, response) => {
      response.statusCode = 503;
      response.end();
    },
    async (url) => assert.deepEqual(await checkHealth(url), { state: 'error', httpStatus: 503 }),
  );
});

test('an answer from something other than the VeriTalk server is unexpected', async () => {
  for (const body of ['<html></html>', '{"status":"down"}', 'null']) {
    await withServer(
      (_, response) => response.end(body),
      async (url) => assert.deepEqual(await checkHealth(url), { state: 'unexpected' }),
    );
  }
});

test('a server that does not answer in time is unreachable', async () => {
  await withServer(
    () => {},
    async (url) => assert.deepEqual(await checkHealth(url, 50), { state: 'unreachable' }),
  );
});

test('a closed port is unreachable', async () => {
  let closedUrl = '';
  await withServer(
    () => {},
    async (url) => {
      closedUrl = url;
    },
  );
  assert.deepEqual(await checkHealth(closedUrl), { state: 'unreachable' });
});

test('the configured address wins over the dev server host', () => {
  assert.equal(
    resolveBaseUrl('https://api.example.com/', '192.168.1.5:8081'),
    'https://api.example.com',
  );
  assert.equal(resolveBaseUrl(undefined, '192.168.1.5:8081'), 'http://192.168.1.5:8000');
  assert.equal(resolveBaseUrl(undefined, undefined), null);
});

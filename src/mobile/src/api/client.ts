import { parseSession } from './parse.ts';
import type { AuthSession } from './types.ts';

/**
 * `code` is a code of the contract (Problem in api/openapi.yaml) or one of these:
 * - `unreachable`: no answer;
 * - `unexpected`: an answer that does not follow the contract, for example from an old server;
 * - `signed_out`: the session is over, the user has to sign in;
 * - `cancelled`: the caller cancelled the request.
 */
export type ApiResult<Data> = { ok: true; data: Data } | { ok: false; code: string };

type RequestOptions = { body?: unknown; signal?: AbortSignal; timeoutMs?: number };
type Answer = { status: number; body: unknown };

const TIMEOUT_MS = 15_000;
/** The server replaces the refresh token, so an answer that is given up on costs the session. */
const RENEW_TIMEOUT_MS = 60_000;

/** Sends requests to the v0 API, with the access token and a new one when it has expired. */
export class ApiClient {
  readonly #url: string | null;
  #accessToken: string | null = null;
  #refreshToken: string | null = null;
  #renewal: Promise<string | null> | null = null;

  /** Called with every new session, and with null when the session is over. */
  onSession: (session: AuthSession | null) => Promise<void> = async () => {};

  constructor(baseUrl: string | null) {
    this.#url = baseUrl === null ? null : `${baseUrl}/v0`;
  }

  /** Continues a session from an earlier start of the app. */
  restore(refreshToken: string) {
    this.#refreshToken = refreshToken;
  }

  /** Registers or signs in. */
  async authenticate(path: string, body: unknown): Promise<ApiResult<AuthSession>> {
    const result = toResult(await this.#send('POST', path, { body }), parseSession);
    if (result.ok) await this.#begin(result.data);
    return result;
  }

  async request<Data>(
    method: string,
    path: string,
    parse: (body: unknown) => Data,
    options: RequestOptions = {},
  ): Promise<ApiResult<Data>> {
    if (this.#accessToken === null) {
      const problem = await this.#renew();
      if (problem !== null) return { ok: false, code: problem };
    }
    const used = this.#accessToken;
    let answer = await this.#send(method, path, options);
    if (typeof answer !== 'string' && answer.status === 401) {
      // Another request may have renewed the session in the meantime.
      const problem = this.#accessToken === used ? await this.#renew() : null;
      if (problem !== null) return { ok: false, code: problem };
      answer = await this.#send(method, path, options);
    }
    return toResult(answer, parse);
  }

  /** Ends the session here even if the server cannot be reached. */
  async signOut() {
    // The token below must be the newest one, so the session is renewed before it is read.
    if (this.#accessToken === null) await this.#renew();
    const body = { refresh_token: this.#refreshToken };
    await this.request('POST', '/auth/sign-out', () => null, { body, timeoutMs: 5000 });
    await this.end();
  }

  async end() {
    this.#accessToken = null;
    this.#refreshToken = null;
    await this.onSession(null);
  }

  async #begin(session: AuthSession) {
    this.#accessToken = session.accessToken;
    this.#refreshToken = session.refreshToken;
    await this.onSession(session);
  }

  /**
   * Gets new tokens. Answers null when that worked, or a problem code. All requests wait for the same
   * renewal: the server closes every session of the user if a refresh token is used twice.
   */
  #renew(): Promise<string | null> {
    this.#renewal ??= this.#requestTokens().finally(() => {
      this.#renewal = null;
    });
    return this.#renewal;
  }

  async #requestTokens(): Promise<string | null> {
    const refreshToken = this.#refreshToken;
    if (refreshToken === null) return 'signed_out';
    const answer = await this.#send('POST', '/auth/refresh', {
      body: { refresh_token: refreshToken },
      timeoutMs: RENEW_TIMEOUT_MS,
    });
    // The user signed out or signed in while the request was running.
    if (this.#refreshToken !== refreshToken) return 'signed_out';
    if (typeof answer !== 'string' && answer.status === 401) {
      await this.end();
      return 'signed_out';
    }
    const result = toResult(answer, parseSession);
    if (!result.ok) return result.code;
    await this.#begin(result.data);
    return null;
  }

  /** The answer of the server, or a problem code when there is none. */
  async #send(
    method: string,
    path: string,
    { body, signal, timeoutMs = TIMEOUT_MS }: RequestOptions,
  ): Promise<Answer | 'unreachable' | 'cancelled'> {
    if (this.#url === null) return 'unreachable';
    const controller = new AbortController();
    const abort = () => controller.abort();
    const timer = setTimeout(abort, timeoutMs);
    if (signal?.aborted) abort();
    signal?.addEventListener('abort', abort);
    const headers: Record<string, string> = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (this.#accessToken !== null) headers.Authorization = `Bearer ${this.#accessToken}`;
    try {
      const response = await fetch(this.#url + path, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: controller.signal,
      });
      return { status: response.status, body: readJson(await response.text()) };
    } catch {
      return signal?.aborted ? 'cancelled' : 'unreachable';
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', abort);
    }
  }
}

function readJson(body: string): unknown {
  try {
    return JSON.parse(body);
  } catch {
    return undefined;
  }
}

function toResult<Data>(
  answer: Answer | 'unreachable' | 'cancelled',
  parse: (body: unknown) => Data,
): ApiResult<Data> {
  if (typeof answer === 'string') return { ok: false, code: answer };
  const { status, body } = answer;
  if (status < 200 || status > 299) {
    const code = (body as { code?: unknown } | null | undefined)?.code;
    return { ok: false, code: typeof code === 'string' ? code : 'unexpected' };
  }
  try {
    return { ok: true, data: parse(body) };
  } catch {
    return { ok: false, code: 'unexpected' };
  }
}

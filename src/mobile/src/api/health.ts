export type ServerStatus =
  | { state: 'ok' }
  | { state: 'unreachable' }
  | { state: 'error'; httpStatus: number }
  | { state: 'unexpected' };

const TIMEOUT_MS = 5000;

/** Calls GET {baseUrl}/health. The server is healthy when it answers 200 with {"status": "ok"}. */
export async function checkHealth(baseUrl: string, timeoutMs = TIMEOUT_MS): Promise<ServerStatus> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${baseUrl}/health`, { signal: controller.signal });
    if (!response.ok) {
      return { state: 'error', httpStatus: response.status };
    }
    const body: unknown = JSON.parse(await response.text());
    const healthy =
      typeof body === 'object' && body !== null && 'status' in body && body.status === 'ok';
    return healthy ? { state: 'ok' } : { state: 'unexpected' };
  } catch (error) {
    return error instanceof SyntaxError ? { state: 'unexpected' } : { state: 'unreachable' };
  } finally {
    clearTimeout(timer);
  }
}

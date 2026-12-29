const RISK_LEVELS = ['none', 'low', 'moderate', 'high'] as const;

export type RiskLevel = (typeof RISK_LEVELS)[number];

export type Analysis = { level: RiskLevel; phrases: string[] };

export type AnalyzeResult =
  | { state: 'ok'; analysis: Analysis }
  | { state: 'unreachable' }
  /** The server did not accept the text, for example because it is too long. */
  | { state: 'rejected' }
  /** The analysis failed or the answer makes no sense, so there is no level to show (SR-4). */
  | { state: 'failed' };

const TIMEOUT_MS = 30_000;

/** Calls POST {baseUrl}/analyze. Aborting the signal cancels the request. */
export async function analyzeText(
  baseUrl: string,
  text: string,
  { signal, timeoutMs = TIMEOUT_MS }: { signal?: AbortSignal; timeoutMs?: number } = {},
): Promise<AnalyzeResult> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(abort, timeoutMs);
  signal?.addEventListener('abort', abort);
  try {
    const response = await fetch(`${baseUrl}/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
      signal: controller.signal,
    });
    if (response.status === 422) return { state: 'rejected' };
    if (!response.ok) return { state: 'failed' };
    const analysis = parseAnalysis(JSON.parse(await response.text()));
    return analysis ? { state: 'ok', analysis } : { state: 'failed' };
  } catch (error) {
    return { state: error instanceof SyntaxError ? 'failed' : 'unreachable' };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}

function parseAnalysis(body: unknown): Analysis | null {
  if (typeof body !== 'object' || body === null) return null;
  if (!('risk_level' in body) || !('evidence' in body) || !Array.isArray(body.evidence)) return null;
  const level = RISK_LEVELS.find((known) => known === body.risk_level);
  const phrases = body.evidence.map((item: { phrase?: unknown } | null) => item?.phrase);
  const valid = phrases.every((phrase) => typeof phrase === 'string' && phrase !== '');
  return level && valid ? { level, phrases: phrases as string[] } : null;
}

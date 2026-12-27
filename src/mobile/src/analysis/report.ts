import type { Analysis, RiskLevel } from '../api/analyze.ts';

/** A supporting phrase and the rest of the line it was found in. */
export type Quote = { before: string; phrase: string; after: string };

/** What the app keeps after an analysis. The full text of the dialogue is not part of it (SR-13). */
export type Report = { level: RiskLevel; quotes: Quote[] };

const MIN_LINES = 2;

export function isTooShort(text: string): boolean {
  return text.split('\n').filter((line) => line.trim() !== '').length < MIN_LINES;
}

export function createReport(text: string, { level, phrases }: Analysis): Report {
  const lines = text.split('\n').map((line) => line.trim());
  return { level, quotes: phrases.map((phrase) => quote(lines, phrase)) };
}

/**
 * The server does not say where a phrase is. If it occurs more than once, for example "да", any
 * choice could show the wrong line as evidence, so the phrase is then shown without its line.
 */
function quote(lines: string[], phrase: string): Quote {
  const found = lines.flatMap((line) => positions(line, phrase).map((start) => ({ line, start })));
  if (found.length !== 1) return { before: '', phrase, after: '' };
  const { line, start } = found[0];
  return { before: line.slice(0, start), phrase, after: line.slice(start + phrase.length) };
}

/** Where the phrase occurs as whole words, so that "да" is not found inside "когда". */
function positions(line: string, phrase: string): number[] {
  const result: number[] = [];
  for (let start = line.indexOf(phrase); start !== -1; start = line.indexOf(phrase, start + 1)) {
    if (!isLetter(line[start - 1]) && !isLetter(line[start + phrase.length])) result.push(start);
  }
  return result;
}

function isLetter(char: string | undefined): boolean {
  return char !== undefined && char.toLowerCase() !== char.toUpperCase();
}

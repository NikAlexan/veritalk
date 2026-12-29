import type { Speaker } from '../api/types.ts';

/** One message. `name` is who said it, if the text says so. */
export type Line = { name: string | null; text: string };

export type Utterance = Line & { speaker: Speaker | null };

/** Limits of the contract (FR-26, FR-30). */
export const MAX_LENGTH = 10_000;
export const MAX_LINES = 500;
export const MIN_LINES = 2;

// WhatsApp export: "22.12.2026, 19:40 - Тимур: Привет" and "[22.12.2026, 19:40:11] Тимур: Привет".
const WHATSAPP =
  /^\u200e?\[?\d{1,2}[./]\d{1,2}[./]\d{2,4},?\s+\d{1,2}:\d{2}(?::\d{2})?(?:\s?[AP]M)?\]?\s*(?:[-–]\s*)?(.*)$/;
// Telegram, copied messages: "Тимур, [22.12.2026 19:40]" and the message on the next lines.
const TELEGRAM = /^(.{1,60}), \[\d{1,2}\.\d{1,2}\.\d{2,4},? \d{1,2}:\d{2}(?::\d{2})?\]$/;
const NAMED = /^([^:]{1,60}):\s+(.*)$/;
// Stands in an export for a photo, a deleted message and so on.
const NOT_TEXT =
  /^\u200e?(<[^>]+>|Данное сообщение удалено\.?|Вы удалили данное сообщение\.?|This message was deleted\.?)$/;
const EDITED = /\s*\u200e?<(Сообщение изменено|This message was edited)>$/;

// One or two capitalised words, for example "Я", "Тимур" or "Әлия Серікқызы".
const CERTAIN_NAME = /^\p{Lu}[\p{L}'’-]*(?: \p{Lu}[\p{L}'’.-]*)?$/u;
const ME = /^(я|мен)$/i;

/** Splits a text into messages. Understands chats exported from WhatsApp and copied from Telegram. */
export function parseDialogue(text: string): Line[] {
  const rows = text.split(/\r?\n/).map((row) => row.trim()).filter((row) => row !== '');
  const exported = rows.some((row) => WHATSAPP.test(row) || TELEGRAM.test(row));
  return exported ? parseExport(rows) : parsePlain(rows);
}

function parseExport(rows: string[]): Line[] {
  const lines: Line[] = [];
  // The message that rows without a date belong to. Null after a system message.
  let current: Line | null = null;
  for (const row of rows) {
    const telegram = row.match(TELEGRAM);
    const whatsapp = telegram === null ? row.match(WHATSAPP) : null;
    if (telegram !== null) {
      current = { name: telegram[1], text: '' };
      lines.push(current);
    } else if (whatsapp !== null) {
      const message = whatsapp[1].match(NAMED);
      current = message && { name: message[1], text: message[2] };
      if (current !== null) lines.push(current);
    } else if (current !== null) {
      current.text = `${current.text} ${row}`.trim();
    }
  }
  return lines
    .map((line) => ({ ...line, text: line.text.replace(EDITED, '') }))
    .filter((line) => line.text !== '' && !NOT_TEXT.test(line.text));
}

/** One message in each row, with or without a name before a colon. */
function parsePlain(rows: string[]): Line[] {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const name = row.match(NAMED)?.[1];
    if (name !== undefined) counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return rows.map((row) => {
    const match = row.match(NAMED);
    // "Одно скажу: ..." is a message. A real name is capitalised or comes back in another row.
    if (match !== null && match[2] !== '') {
      const [, name, text] = match;
      if (CERTAIN_NAME.test(name) || ME.test(name) || (counts.get(name) ?? 0) > 1) {
        return { name, text };
      }
    }
    return { name: null, text: row };
  });
}

export function namesOf(lines: Line[]): string[] {
  return [...new Set(lines.flatMap(({ name }) => (name === null ? [] : [name])))];
}

/** The name of the user, if the text makes it clear. */
export function findMe(names: string[]): string | null {
  return names.find((name) => ME.test(name)) ?? null;
}

/**
 * Proposes who said each message (FR-27). With two names and neither of them "Я", only the user
 * knows which one they are. A single other name is the other person.
 */
export function markSpeakers(lines: Line[], me: string | null): Utterance[] {
  const undecided = me === null && namesOf(lines).length > 1;
  return lines.map((line) => {
    if (line.name === null || undecided) return { ...line, speaker: null };
    return { ...line, speaker: line.name === me ? 'user' : 'other' };
  });
}

export function lengthOf(lines: Line[]): number {
  return lines.reduce((sum, { text }) => sum + text.length, 0);
}

/** The newest messages that fit into one analysis. */
export function takeLast(lines: Line[]): Line[] {
  let length = 0;
  let start = lines.length;
  while (start > 0 && lines.length - start < MAX_LINES) {
    length += lines[start - 1].text.length;
    if (length > MAX_LENGTH) break;
    start -= 1;
  }
  return lines.slice(start);
}

/** The form in which the user sees and edits an imported chat. */
export function toText(lines: Line[]): string {
  return lines.map(({ name, text }) => (name === null ? text : `${name}: ${text}`)).join('\n');
}

import {
  LANGUAGES,
  PROTECTIVE_TYPES,
  RISK_LEVELS,
  RISK_TYPES,
  SPEAKERS,
  type AuthSession,
  type Consents,
  type Finding,
  type OwnReport,
  type Page,
  type Person,
  type Position,
  type ReportContent,
  type ReportSummary,
  type Share,
  type SharedReport,
  type SharedSummary,
  type User,
} from './types.ts';

// Each function throws when the answer is not what the contract says. The client then reports an
// error, so an answer that is not understood never becomes a level (SR-4).

type Json = Record<string, unknown>;

function object(value: unknown): Json {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new TypeError();
  return value as Json;
}

function list<Item>(value: unknown, parse: (item: unknown) => Item): Item[] {
  if (!Array.isArray(value)) throw new TypeError();
  return value.map(parse);
}

function text(value: unknown): string {
  if (typeof value !== 'string' || value === '') throw new TypeError();
  return value;
}

function textOrNull(value: unknown): string | null {
  return value === null ? null : text(value);
}

function flag(value: unknown): boolean {
  if (typeof value !== 'boolean') throw new TypeError();
  return value;
}

function whole(value: unknown): number {
  if (!Number.isInteger(value) || (value as number) < 0) throw new TypeError();
  return value as number;
}

function oneOf<Value extends string>(known: readonly Value[]): (value: unknown) => Value {
  return (value) => {
    const found = known.find((item) => item === value);
    if (found === undefined) throw new TypeError();
    return found;
  };
}

function date(value: unknown): number {
  // The server sends microseconds. JavaScript promises to read only milliseconds.
  const time = Date.parse(text(value).replace(/(\.\d{3})\d+/, '$1'));
  if (Number.isNaN(time)) throw new TypeError();
  return time;
}

const level = oneOf(RISK_LEVELS);

function position(value: unknown): Position {
  const { utterance, start, end } = object(value);
  return { utterance: whole(utterance), start: whole(start), end: whole(end) };
}

function finding<Type extends string>(types: readonly Type[]): (value: unknown) => Finding<Type> {
  return (value) => {
    const body = object(value);
    return {
      type: oneOf(types)(body.type),
      speaker: oneOf(SPEAKERS)(body.speaker),
      phrase: text(body.phrase),
      unclear: flag(body.unclear),
      recent: body.recent === true,
      position: body.position === undefined ? null : position(body.position),
    };
  };
}

function content(body: Json): ReportContent {
  return {
    level: level(body.level),
    languages: list(body.languages, oneOf(LANGUAGES)),
    risks: list(body.risk_indicators, finding(RISK_TYPES)),
    protective: list(body.protective_factors, finding(PROTECTIVE_TYPES)),
    createdAt: date(body.created_at),
  };
}

export function parseAnalysis(value: unknown): OwnReport {
  const body = object(value);
  return { ...content(body), id: textOrNull(body.id), shareCount: 0 };
}

export function parseReport(value: unknown): OwnReport {
  const body = object(value);
  return { ...content(body), id: text(body.id), shareCount: whole(body.share_count) };
}

function summary(value: unknown): ReportSummary {
  const body = object(value);
  return {
    id: text(body.id),
    level: level(body.level),
    createdAt: date(body.created_at),
    shareCount: whole(body.share_count),
  };
}

function page<Item>(value: unknown, parse: (item: unknown) => Item): Page<Item> {
  const body = object(value);
  return { items: list(body.items, parse), next: textOrNull(body.next_cursor) };
}

export const parseReportPage = (value: unknown) => page(value, summary);

function person(value: unknown): Person {
  const body = object(value);
  return { email: text(body.email), name: textOrNull(body.display_name) };
}

export function parseSharedReport(value: unknown): SharedReport {
  const body = object(value);
  return { ...content(body), owner: person(body.owner) };
}

function sharedSummary(value: unknown): SharedSummary {
  const body = object(value);
  return {
    shareId: text(body.share_id),
    owner: person(body.owner),
    level: level(body.level),
    createdAt: date(body.created_at),
  };
}

export const parseSharedPage = (value: unknown) => page(value, sharedSummary);

export function parseShare(value: unknown): Share {
  const body = object(value);
  return { id: text(body.id), email: text(body.recipient_email) };
}

export const parseShares = (value: unknown) => list(object(value).items, parseShare);

export function parseUser(value: unknown): User {
  const body = object(value);
  return {
    email: text(body.email),
    emailVerified: flag(body.email_verified),
    name: textOrNull(body.display_name),
  };
}

export function parseSession(value: unknown): AuthSession {
  const body = object(value);
  return {
    accessToken: text(body.access_token),
    refreshToken: text(body.refresh_token),
    user: parseUser(body.user),
  };
}

export function parseConsents(value: unknown): Consents {
  const body = object(value);
  const analysis = object(body.analysis);
  const storage = object(body.storage);
  return {
    analysis: flag(analysis.granted),
    storage: flag(storage.granted),
    answered: analysis.changed_at !== null && storage.changed_at !== null,
  };
}

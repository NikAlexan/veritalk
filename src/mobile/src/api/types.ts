// What the app uses from the v0 contract (api/openapi.yaml), after parse.ts has checked it.

export const RISK_LEVELS = ['none', 'low', 'moderate', 'high'] as const;
export type RiskLevel = (typeof RISK_LEVELS)[number];

export const RISK_TYPES = [
  'desire_to_die',
  'suicidal_ideation',
  'preparation',
  'past_attempt',
  'farewell',
  'acute_crisis',
  'hopelessness',
  'burdensomeness',
  'isolation',
] as const;
export type RiskType = (typeof RISK_TYPES)[number];

export const PROTECTIVE_TYPES = ['reasons_for_living', 'help_seeking', 'support'] as const;
export type ProtectiveType = (typeof PROTECTIVE_TYPES)[number];

export const SPEAKERS = ['user', 'other'] as const;
/** "user" is the person who submits the text, "other" is the other person in the conversation. */
export type Speaker = (typeof SPEAKERS)[number];

export const LANGUAGES = ['ru', 'kk'] as const;
export type Language = (typeof LANGUAGES)[number];

export type Position = { utterance: number; start: number; end: number };

export type Finding<Type> = {
  type: Type;
  speaker: Speaker;
  phrase: string;
  unclear: boolean;
  recent: boolean;
  /** Only right after the analysis. A saved report does not have it (RD-2). */
  position: Position | null;
};

export type ReportContent = {
  level: RiskLevel;
  languages: Language[];
  risks: Finding<RiskType>[];
  protective: Finding<ProtectiveType>[];
  createdAt: number;
};

export type OwnReport = ReportContent & {
  /** Null if the report was not saved. */
  id: string | null;
  shareCount: number;
};

export type ReportSummary = {
  id: string;
  level: RiskLevel;
  createdAt: number;
  shareCount: number;
};

export type Person = { email: string; name: string | null };

export type SharedReport = ReportContent & { owner: Person };

export type SharedSummary = {
  shareId: string;
  owner: Person;
  level: RiskLevel;
  createdAt: number;
};

export type Share = { id: string; email: string };

export type Page<Item> = { items: Item[]; next: string | null };

export type User = { email: string; emailVerified: boolean; name: string | null };

export type AuthSession = { accessToken: string; refreshToken: string; user: User };

export type Consents = {
  analysis: boolean;
  storage: boolean;
  /** The user has answered both questions, whatever the answers were. */
  answered: boolean;
};

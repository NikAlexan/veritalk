import type { Href } from 'expo-router';

import type { RiskLevel } from '@/api/types';

// The generated route types only know "/index" for a home screen inside a group, but that address
// does not open. "/" does.
export const HOME = '/' as Href;

/** `id` is a saved report and `shareId` one from a relative. Without both it is the newest result. */
export type ReportSource = { id?: string; shareId?: string };

/** At the high level help comes before the report, wherever the report comes from (SR-5). */
export function reportRoute(level: RiskLevel, source: ReportSource): Href {
  return level === 'high' ? { pathname: '/safe-response', params: source } : open(source);
}

export function afterHelp(source: ReportSource): Href {
  return open({ ...source, helpSeen: '1' });
}

function open(params: ReportSource & { helpSeen?: '1' }): Href {
  return { pathname: params.shareId === undefined ? '/report' : '/shared-report', params };
}

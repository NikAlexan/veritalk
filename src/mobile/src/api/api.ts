import { ApiClient } from './client.ts';
import {
  parseAnalysis,
  parseConsents,
  parseReport,
  parseReportPage,
  parseShare,
  parseSharedPage,
  parseSharedReport,
  parseShares,
} from './parse.ts';
import type { Speaker } from './types.ts';

/** The version of the text on the consent screen. Change it together with the text (FR-2). */
const CONSENT_TEXT_VERSION = '1.0';
/** An analysis may take longer than other requests. */
const ANALYSIS_TIMEOUT_MS = 30_000;

const nothing = () => null;

/** The endpoints of the v0 contract that the app uses. */
export function createApi(baseUrl: string | null) {
  const client = new ApiClient(baseUrl);
  return {
    client,
    register: (email: string, password: string, name: string) =>
      client.authenticate('/auth/register', {
        email,
        password,
        ...(name !== '' && { display_name: name }),
      }),
    signIn: (email: string, password: string) =>
      client.authenticate('/auth/sign-in', { email, password }),
    deleteAccount: () => client.request('DELETE', '/me', nothing),

    consents: () => client.request('GET', '/consents', parseConsents),
    setConsent: (scope: 'analysis' | 'storage', granted: boolean) =>
      client.request('PUT', `/consents/${scope}`, parseConsents, {
        body: { granted, text_version: CONSENT_TEXT_VERSION },
      }),

    analyse: (utterances: { speaker: Speaker; text: string }[], signal: AbortSignal) =>
      client.request('POST', '/analyses', parseAnalysis, {
        body: { utterances },
        signal,
        timeoutMs: ANALYSIS_TIMEOUT_MS,
      }),

    reports: (cursor: string | null) =>
      client.request('GET', `/reports${pageQuery(cursor)}`, parseReportPage),
    report: (id: string) => client.request('GET', `/reports/${id}`, parseReport),
    deleteReport: (id: string) => client.request('DELETE', `/reports/${id}`, nothing),
    deleteAllReports: () => client.request('DELETE', '/reports', nothing),

    sharePreview: (id: string) =>
      client.request('GET', `/reports/${id}/share-preview`, parseSharedReport),
    shares: (id: string) => client.request('GET', `/reports/${id}/shares`, parseShares),
    share: (id: string, email: string) =>
      client.request('POST', `/reports/${id}/shares`, parseShare, {
        body: { recipient_email: email },
      }),
    closeShare: (id: string, shareId: string) =>
      client.request('DELETE', `/reports/${id}/shares/${shareId}`, nothing),

    sharedReports: (cursor: string | null) =>
      client.request('GET', `/shared-reports${pageQuery(cursor)}`, parseSharedPage),
    sharedReport: (shareId: string) =>
      client.request('GET', `/shared-reports/${shareId}`, parseSharedReport),
  };
}

function pageQuery(cursor: string | null): string {
  return cursor === null ? '' : `?cursor=${encodeURIComponent(cursor)}`;
}

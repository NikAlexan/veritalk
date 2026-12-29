import { createContext, use, useEffect, useRef, useState, type ReactNode } from 'react';

import type { ApiResult } from '@/api/client';
import { api } from '@/api/config';
import type { AuthSession, Consents, User } from '@/api/types';
import { loadSession, saveSession, type StoredSession } from '@/session/session-storage';

const NO_CONSENTS: Consents = { analysis: false, storage: false, answered: false };

type Session = {
  user: User | null;
  consents: Consents;
  signIn: (email: string, password: string) => Promise<ApiResult<AuthSession>>;
  register: (email: string, password: string, name: string) => Promise<ApiResult<AuthSession>>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<ApiResult<null>>;
  setConsents: (next: Pick<Consents, 'analysis' | 'storage'>) => Promise<ApiResult<null>>;
};

const SessionContext = createContext<Session | null>(null);

type SessionProviderProps = { children: ReactNode; onReady: () => void };

/** Opens the session from the last start and renders the app after that. */
export function SessionProvider({ children, onReady }: SessionProviderProps) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<StoredSession | null>(null);
  // The user is let in when their consents are known too. Otherwise the consent screen would flash.
  const [entering, setEntering] = useState(false);
  // The newest session, because several requests can change it before the next render.
  const latest = useRef<StoredSession | null>(null);

  useEffect(() => {
    async function update(next: StoredSession | null) {
      latest.current = next;
      setSession(next);
      // Without storage the session still works until the app closes.
      await saveSession(next).catch(() => {});
    }

    api.client.onSession = async (next) => {
      if (next === null) return update(null);
      const { refreshToken, user } = next;
      const known = latest.current?.user.email === user.email ? latest.current.consents : null;
      await update({ refreshToken, user, consents: known });
    };

    async function start() {
      const stored = await loadSession();
      if (stored !== null) {
        latest.current = stored;
        setSession(stored);
        api.client.restore(stored.refreshToken);
        // Another phone may have changed them.
        if (stored.consents === null) await refreshConsents(latest, setSession);
        else void refreshConsents(latest, setSession);
      }
      setReady(true);
      onReady();
    }
    void start();
  }, [onReady]);

  if (!ready) return null;

  async function enter(request: Promise<ApiResult<AuthSession>>) {
    setEntering(true);
    const result = await request;
    if (result.ok) await refreshConsents(latest, setSession);
    setEntering(false);
    return result;
  }

  const value: Session = {
    user: entering ? null : (session?.user ?? null),
    consents: session?.consents ?? NO_CONSENTS,
    signIn: (email, password) => enter(api.signIn(email, password)),
    register: (email, password, name) => enter(api.register(email, password, name)),
    signOut: () => api.client.signOut(),
    async deleteAccount() {
      const result = await api.deleteAccount();
      if (result.ok) await api.client.end();
      return result;
    },
    async setConsents(next) {
      const current = latest.current?.consents ?? NO_CONSENTS;
      for (const scope of ['analysis', 'storage'] as const) {
        if (current.answered && current[scope] === next[scope]) continue;
        const result = await api.setConsent(scope, next[scope]);
        if (!result.ok) return result;
        await keepConsents(latest, setSession, result.data);
      }
      return { ok: true, data: null };
    },
  };
  return <SessionContext value={value}>{children}</SessionContext>;
}

type Latest = { current: StoredSession | null };
type SetSession = (session: StoredSession | null) => void;

async function refreshConsents(latest: Latest, setSession: SetSession) {
  const result = await api.consents();
  if (result.ok) await keepConsents(latest, setSession, result.data);
}

async function keepConsents(latest: Latest, setSession: SetSession, consents: Consents) {
  if (latest.current === null) return;
  latest.current = { ...latest.current, consents };
  setSession(latest.current);
  await saveSession(latest.current).catch(() => {});
}

export function useSession(): Session {
  const value = use(SessionContext);
  if (value === null) throw new Error('useSession needs a SessionProvider');
  return value;
}

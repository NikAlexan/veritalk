import * as SecureStore from 'expo-secure-store';

import type { Consents, User } from '@/api/types';

const KEY = 'veritalk.session';

/** Everything the app keeps on the phone. It holds no reports and no dialogues. */
export type StoredSession = {
  refreshToken: string;
  user: User;
  /** The last known answer of the server, so that the app opens without a connection. */
  consents: Consents | null;
};

export async function loadSession(): Promise<StoredSession | null> {
  try {
    const json = await SecureStore.getItemAsync(KEY);
    return json === null ? null : (JSON.parse(json) as StoredSession);
  } catch {
    return null;
  }
}

export async function saveSession(session: StoredSession | null): Promise<void> {
  if (session === null) await SecureStore.deleteItemAsync(KEY);
  else await SecureStore.setItemAsync(KEY, JSON.stringify(session));
}

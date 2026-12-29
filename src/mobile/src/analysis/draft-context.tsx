import { createContext, use, useState, type ReactNode } from 'react';

import type { OwnReport } from '@/api/types';
import { useSession } from '@/session/session-context';

/** A report right after the analysis, with the messages for highlighting (FR-12). */
export type FreshReport = { report: OwnReport; messages: string[] };

type Draft = {
  text: string;
  setText: (text: string) => void;
  fresh: FreshReport | null;
  /** Also forgets the text, because the report is all that is still needed. */
  showFresh: (fresh: FreshReport) => void;
  /** After the report was deleted. */
  closeFresh: () => void;
};

const DraftContext = createContext<Draft | null>(null);

/** The dialogue and its report between screens. They are in memory only (NFR-7). */
export function DraftProvider({ children }: { children: ReactNode }) {
  const [text, setText] = useState('');
  const [fresh, setFresh] = useState<FreshReport | null>(null);
  // Another person who signs in on this phone must not see the dialogue.
  const email = useSession().user?.email ?? null;
  const [owner, setOwner] = useState(email);
  if (owner !== email) {
    setOwner(email);
    setText('');
    setFresh(null);
  }
  const draft: Draft = {
    text,
    setText,
    fresh,
    showFresh(next) {
      setFresh(next);
      setText('');
    },
    closeFresh: () => setFresh(null),
  };
  return <DraftContext value={draft}>{children}</DraftContext>;
}

export function useDraft(): Draft {
  const value = use(DraftContext);
  if (value === null) throw new Error('useDraft needs a DraftProvider');
  return value;
}

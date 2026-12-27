import { createContext, use, useState, type ReactNode } from 'react';

import type { Report } from '@/analysis/report';

type ReportContextValue = {
  report: Report | null;
  setReport: (report: Report | null) => void;
};

const ReportContext = createContext<ReportContextValue | null>(null);

/** Holds the last report in memory only. It is gone when the app closes. */
export function ReportProvider({ children }: { children: ReactNode }) {
  const [report, setReport] = useState<Report | null>(null);
  return <ReportContext value={{ report, setReport }}>{children}</ReportContext>;
}

export function useReport(): ReportContextValue {
  const value = use(ReportContext);
  if (value === null) throw new Error('useReport needs a ReportProvider');
  return value;
}

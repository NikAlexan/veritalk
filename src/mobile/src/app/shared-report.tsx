import { Redirect, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';

import { api } from '@/api/config';
import { useLoaded } from '@/api/use-loaded';
import { AppText } from '@/components/app-text';
import { ContactsRow } from '@/components/contacts-row';
import { EmptyState } from '@/components/empty-state';
import { LockSimpleIcon } from '@/components/icons';
import { Loading, LoadProblem } from '@/components/problem';
import { ReportView } from '@/components/report-view';
import { Screen } from '@/components/screen';
import { reportRoute } from '@/content/navigation';

/** A relative can only read the report (FR-20). */
export default function SharedReportScreen() {
  const { shareId = '', helpSeen } = useLocalSearchParams<{ shareId: string; helpSeen?: string }>();
  const { data, problem, reload } = useLoaded(useCallback(() => api.sharedReport(shareId), [shareId]));

  // First, because the access can be closed while the report is open.
  if (problem === 'access_closed' || problem === 'not_found') {
    return (
      <Screen>
        <EmptyState
          icon={LockSimpleIcon}
          title={problem === 'access_closed' ? 'Доступ закрыт' : 'Отчёт удалён'}
        />
        <ContactsRow />
      </Screen>
    );
  }
  if (data === null) {
    return (
      <Screen>
        {problem === null ? <Loading /> : <LoadProblem code={problem} onRetry={reload} />}
        <ContactsRow />
      </Screen>
    );
  }
  if (data.level === 'high' && helpSeen === undefined) {
    return <Redirect href={reportRoute(data.level, { shareId })} />;
  }

  const { name, email } = data.owner;
  return (
    <Screen>
      <ReportView content={data} userLabel={name ?? email} />
      <AppText variant="small" color="textSecondary">
        Отчётом с вами делится {name === null ? email : `${name} (${email})`}.
      </AppText>
    </Screen>
  );
}

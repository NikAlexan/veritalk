import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';

import { api } from '@/api/config';
import { usePages } from '@/api/use-loaded';
import { Button } from '@/components/button';
import { RowGroup } from '@/components/card';
import { EmptyState } from '@/components/empty-state';
import { FileTextIcon, UsersIcon } from '@/components/icons';
import { Loading, LoadProblem, ProblemText } from '@/components/problem';
import { ReportRow } from '@/components/report-row';
import { TabScreen } from '@/components/screen';
import { Segmented } from '@/components/segmented';
import { formatDate } from '@/content/format';
import { reportRoute } from '@/content/navigation';
import { useSession } from '@/session/session-context';

const LISTS: { value: 'own' | 'shared'; label: string }[] = [
  { value: 'own', label: 'Мои' },
  { value: 'shared', label: 'От близких' },
];

export default function HistoryScreen() {
  const [list, setList] = useState(LISTS[0].value);
  const tabs = <Segmented options={LISTS} value={list} onChange={setList} />;
  return list === 'own' ? <OwnReports tabs={tabs} /> : <SharedReports tabs={tabs} />;
}

function OwnReports({ tabs }: { tabs: ReactNode }) {
  const router = useRouter();
  const { consents } = useSession();
  const pages = usePages(api.reports);
  return (
    <ReportList
      tabs={tabs}
      pages={pages}
      empty={
        <EmptyState
          icon={FileTextIcon}
          title="Отчётов пока нет"
          text={consents.storage ? undefined : 'Сохранение отчётов выключено.'}>
          <Button label="Проверить разговор" onPress={() => router.push('/text-input')} />
          {!consents.storage && (
            <Button
              kind="secondary"
              label="Открыть настройки"
              onPress={() => router.navigate('/settings')}
            />
          )}
        </EmptyState>
      }>
      {pages.items?.map(({ id, level, createdAt, shareCount }) => (
        <ReportRow
          key={id}
          level={level}
          text={`${formatDate(createdAt)}${shareCount > 0 ? ' · доступ открыт' : ''}`}
          onPress={() => router.push(reportRoute(level, { id }))}
        />
      ))}
    </ReportList>
  );
}

function SharedReports({ tabs }: { tabs: ReactNode }) {
  const router = useRouter();
  const { user } = useSession();
  const pages = usePages(api.sharedReports);
  return (
    <ReportList
      tabs={tabs}
      pages={pages}
      empty={
        <EmptyState
          icon={UsersIcon}
          title="Отчётов от близких нет"
          text={
            user?.emailVerified
              ? undefined
              : 'Они приходят на подтверждённую почту. Ваша пока не подтверждена.'
          }
        />
      }>
      {pages.items?.map(({ shareId, owner, level, createdAt }) => (
        <ReportRow
          key={shareId}
          level={level}
          text={`${owner.name ?? owner.email} · ${formatDate(createdAt)}`}
          onPress={() => router.push(reportRoute(level, { shareId }))}
        />
      ))}
    </ReportList>
  );
}

type ReportListProps = {
  tabs: ReactNode;
  pages: ReturnType<typeof usePages<unknown>>;
  empty: ReactNode;
  children: ReactNode;
};

function ReportList({ tabs, pages, empty, children }: ReportListProps) {
  const { items, problem, loading, refreshing, hasMore, loadMore, reload } = pages;
  return (
    <TabScreen title="История" refreshing={refreshing} onRefresh={reload}>
      {tabs}
      {items === null &&
        (problem === null ? <Loading /> : <LoadProblem code={problem} onRetry={reload} />)}
      {items !== null && problem !== null && <ProblemText code={problem} />}
      {items?.length === 0 && empty}
      {items !== null && items.length > 0 && <RowGroup>{children}</RowGroup>}
      {hasMore && (
        <Button kind="secondary" label="Показать ещё" busy={loading} onPress={loadMore} />
      )}
    </TabScreen>
  );
}

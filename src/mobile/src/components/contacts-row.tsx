import { useRouter } from 'expo-router';

import { RowGroup } from '@/components/card';
import { LifebuoyIcon } from '@/components/icons';
import { PressableRow } from '@/components/row';

/** Leads to the crisis contacts from any screen (SR-8). */
export function ContactsRow() {
  const router = useRouter();
  return (
    <RowGroup>
      <PressableRow
        icon={LifebuoyIcon}
        title="Кризисные контакты"
        onPress={() => router.push('/crisis-contacts')}
      />
    </RowGroup>
  );
}

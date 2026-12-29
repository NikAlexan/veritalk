import { Contacts } from '@/components/contacts';
import { Screen } from '@/components/screen';

/** The same contacts as on the help tab, for screens that open before or over the tabs. */
export default function CrisisContactsScreen() {
  return (
    <Screen>
      <Contacts />
    </Screen>
  );
}

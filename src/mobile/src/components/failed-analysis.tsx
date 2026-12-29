import { useRouter } from 'expo-router';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { CallButtons } from '@/components/call-buttons';
import { Card } from '@/components/card';
import { describeProblem } from '@/content/problems';
import { ANALYSIS_FAILED } from '@/content/safety';

/** No level, the required words, the reason and the contacts (SR-4, FR-30). */
export function FailedAnalysis({ code }: { code: string }) {
  const router = useRouter();
  return (
    <Card>
      <AppText
        variant="bodyStrong"
        accessibilityRole="alert"
        accessibilityLiveRegion="assertive">
        {ANALYSIS_FAILED}
      </AppText>
      <AppText>{describeProblem(code)}</AppText>
      <CallButtons support />
      <Button
        kind="secondary"
        label="Кризисные контакты"
        onPress={() => router.push('/crisis-contacts')}
      />
    </Card>
  );
}

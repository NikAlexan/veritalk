import { useCallback, useEffect, useState } from 'react';

import { API_URL } from '@/api/config';
import { checkHealth, type ServerStatus } from '@/api/health';
import { ArrowClockwiseIcon } from '@/components/icons';
import { PressableRow } from '@/components/row';
import { useColors } from '@/theme/colors';

function describe(status: ServerStatus | null): string {
  if (API_URL === null) return 'Адрес сервера не задан';
  if (status === null) return 'Проверяем…';
  switch (status.state) {
    case 'ok':
      return 'Сервер работает';
    case 'unreachable':
      return 'Нет связи с сервером';
    case 'error':
      return `Сервер ответил с ошибкой ${status.httpStatus}`;
    case 'unexpected':
      return 'Сервер прислал непонятный ответ';
  }
}

export function ServerStatusRow() {
  const colors = useColors();
  const [status, setStatus] = useState<ServerStatus | null>(null);

  const refresh = useCallback(async () => {
    if (API_URL === null) return;
    setStatus(null);
    setStatus(await checkHealth(API_URL));
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <PressableRow
      title={describe(status)}
      text={API_URL ?? undefined}
      accessibilityLabel={`${describe(status)}. Проверить снова`}
      onPress={refresh}
      end={<ArrowClockwiseIcon size={22} color={colors.textSecondary} />}
    />
  );
}

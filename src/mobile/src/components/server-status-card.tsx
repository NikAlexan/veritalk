import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { API_URL } from '@/api/config';
import { checkHealth, type ServerStatus } from '@/api/health';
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

export function ServerStatusCard() {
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

  const color =
    API_URL !== null && status === null
      ? colors.textSecondary
      : status?.state === 'ok'
        ? colors.success
        : colors.error;

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Text accessibilityLiveRegion="polite" style={[styles.status, { color }]}>
        {describe(status)}
      </Text>
      {API_URL !== null && (
        <Text style={[styles.url, { color: colors.textSecondary }]}>{API_URL}</Text>
      )}
      <Pressable accessibilityRole="button" onPress={refresh} style={styles.retry}>
        <Text style={[styles.retryLabel, { color: colors.accent }]}>Проверить снова</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 16,
    gap: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  status: {
    fontSize: 18,
    fontWeight: '700',
  },
  url: {
    fontSize: 14,
  },
  retry: {
    minHeight: 48,
    justifyContent: 'center',
  },
  retryLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
});

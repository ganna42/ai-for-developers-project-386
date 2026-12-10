import { Badge, Container, Stack, Text, Title } from '@mantine/core';
import { useEffect, useState } from 'react';
import { getHealth } from './api';

type ApiStatus = 'loading' | 'ok' | 'error';

const STATUS_LABEL: Record<ApiStatus, string> = {
  loading: 'Проверяем сервис…',
  ok: 'Сервис доступен',
  error: 'Сервис недоступен',
};

const STATUS_COLOR: Record<ApiStatus, string> = {
  loading: 'gray',
  ok: 'green',
  error: 'red',
};

export function App() {
  const [status, setStatus] = useState<ApiStatus>('loading');

  useEffect(() => {
    let cancelled = false;

    getHealth()
      .then(({ data, error }) => {
        if (cancelled) {
          return;
        }

        setStatus(!error && data?.status === 'ok' ? 'ok' : 'error');
      })
      .catch(() => {
        if (!cancelled) {
          setStatus('error');
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <Container size="sm" py="xl">
      <Stack gap="md">
        <Title order={1}>Календарь звонков</Title>
        <Text c="dimmed">Сервис бронирования слотов: каркас приложения.</Text>
        <Badge color={STATUS_COLOR[status]} variant="light">
          {STATUS_LABEL[status]}
        </Badge>
      </Stack>
    </Container>
  );
}

import type { MeetingType } from '@booking/api-client';
import { Anchor, Badge, Container, Loader, Stack, Text, Title } from '@mantine/core';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { meetingTypesRead } from '../api';

type LoadState = 'loading' | 'ready' | 'not-found' | 'error';

export function MeetingTypePage() {
  const { typeId } = useParams();
  const [meetingType, setMeetingType] = useState<MeetingType>();
  const [loadState, setLoadState] = useState<LoadState>('loading');

  useEffect(() => {
    let active = true;

    setLoadState('loading');

    meetingTypesRead({ path: { id: typeId ?? '' } })
      .then(({ data, error, response }) => {
        if (!active) {
          return;
        }

        if (data) {
          setMeetingType(data);
          setLoadState('ready');
          return;
        }

        setLoadState(error && response?.status === 404 ? 'not-found' : 'error');
      })
      .catch(() => {
        if (active) {
          setLoadState('error');
        }
      });

    return () => {
      active = false;
    };
  }, [typeId]);

  return (
    <Container size="sm" py="xl">
      <Stack gap="md">
        {loadState === 'loading' && <Loader size="sm" aria-label="Загрузка вида брони" />}
        {loadState === 'error' && <Text c="red">Не удалось загрузить вид брони</Text>}
        {loadState === 'not-found' && (
          <>
            <Title order={1}>Тип встречи не найден</Title>
            <Text c="dimmed">Возможно, ссылка устарела или вид брони удалён.</Text>
            <Anchor component={Link} to="/booking" w="fit-content">
              Вернуться к списку видов брони
            </Anchor>
          </>
        )}
        {loadState === 'ready' && meetingType && (
          <>
            <Title order={1}>{meetingType.name}</Title>
            <Text c="dimmed">{meetingType.description}</Text>
            <Badge variant="light" w="fit-content">{`${meetingType.durationMinutes} мин`}</Badge>
            <Anchor component={Link} to="/booking" w="fit-content">
              К списку видов брони
            </Anchor>
          </>
        )}
      </Stack>
    </Container>
  );
}

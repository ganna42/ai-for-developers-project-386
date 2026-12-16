import type { MeetingType } from '@booking/api-client';
import { Anchor, Badge, Card, Container, Group, Loader, Stack, Text, Title } from '@mantine/core';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { meetingTypesList } from '../api';

type LoadState = 'loading' | 'ready' | 'error';

export function BookingPage() {
  const [meetingTypes, setMeetingTypes] = useState<MeetingType[]>([]);
  const [loadState, setLoadState] = useState<LoadState>('loading');

  useEffect(() => {
    let active = true;

    meetingTypesList()
      .then(({ data, error }) => {
        if (!active) {
          return;
        }

        if (error || !data) {
          setLoadState('error');
          return;
        }

        setMeetingTypes(data);
        setLoadState('ready');
      })
      .catch(() => {
        if (active) {
          setLoadState('error');
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <Container size="sm" py="xl">
      <Stack gap="md">
        <Title order={1}>Запись на звонок</Title>
        {loadState === 'loading' && <Loader size="sm" aria-label="Загрузка видов брони" />}
        {loadState === 'error' && <Text c="red">Не удалось загрузить виды брони</Text>}
        {loadState === 'ready' &&
          (meetingTypes.length === 0 ? (
            <Text c="dimmed">Пока нет видов брони</Text>
          ) : (
            <Stack gap="sm">
              {meetingTypes.map((meetingType) => (
                <Anchor
                  key={meetingType.id}
                  component={Link}
                  to={`/booking/${meetingType.id}`}
                  underline="never"
                  c="inherit"
                  display="block"
                >
                  <Card withBorder padding="lg" radius="md">
                    <Stack gap="xs">
                      <Group justify="space-between" align="center" wrap="nowrap">
                        <Title order={2} size="h4">
                          {meetingType.name}
                        </Title>
                        <Badge variant="light">{`${meetingType.durationMinutes} мин`}</Badge>
                      </Group>
                      <Text c="dimmed">{meetingType.description}</Text>
                    </Stack>
                  </Card>
                </Anchor>
              ))}
            </Stack>
          ))}
        <Anchor component={Link} to="/" w="fit-content">
          На главную
        </Anchor>
      </Stack>
    </Container>
  );
}

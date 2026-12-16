import type { Booking, MeetingType } from '@booking/api-client';
import {
  Anchor,
  Badge,
  Card,
  Container,
  Group,
  Loader,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { bookingsUpcoming, meetingTypesList } from '../api';
import { OWNER_TIME_ZONE, ownerDateLabel, timeLabel } from '../format';

type LoadState = 'loading' | 'ready' | 'error';

export function AdminBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [meetingTypes, setMeetingTypes] = useState<MeetingType[]>([]);
  const [loadState, setLoadState] = useState<LoadState>('loading');

  useEffect(() => {
    let active = true;

    Promise.all([bookingsUpcoming(), meetingTypesList()])
      .then(([bookingsResult, typesResult]) => {
        if (!active) {
          return;
        }

        if (
          bookingsResult.error ||
          !bookingsResult.data ||
          typesResult.error ||
          !typesResult.data
        ) {
          setLoadState('error');
          return;
        }

        setBookings(bookingsResult.data);
        setMeetingTypes(typesResult.data);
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

  const typesById = new Map(meetingTypes.map((meetingType) => [meetingType.id, meetingType]));

  return (
    <Container size="sm" py="xl">
      <Stack gap="lg">
        <Title order={1}>Предстоящие встречи</Title>
        {loadState === 'loading' && <Loader size="sm" aria-label="Загрузка предстоящих встреч" />}
        {loadState === 'error' && (
          <Text c="red">Не удалось загрузить предстоящие встречи</Text>
        )}
        {loadState === 'ready' &&
          (bookings.length === 0 ? (
            <Text c="dimmed">Предстоящих встреч нет</Text>
          ) : (
            <Stack gap="sm">
              {bookings.map((booking) => {
                const meetingType = typesById.get(booking.typeId);

                return (
                  <Card key={booking.id} withBorder padding="lg" radius="md">
                    <Stack gap="xs">
                      <Group justify="space-between" align="center" wrap="nowrap">
                        <Title order={2} size="h4">
                          {meetingType?.name ?? booking.typeId}
                        </Title>
                        {meetingType && (
                          <Badge variant="light">{`${meetingType.durationMinutes} мин`}</Badge>
                        )}
                      </Group>
                      <Text c="dimmed">{ownerDateLabel(booking.start)}</Text>
                      <Text>{`${timeLabel(booking.start)}–${timeLabel(booking.end)} (${OWNER_TIME_ZONE})`}</Text>
                    </Stack>
                  </Card>
                );
              })}
            </Stack>
          ))}
        <Anchor component={Link} to="/" w="fit-content">
          На главную
        </Anchor>
      </Stack>
    </Container>
  );
}

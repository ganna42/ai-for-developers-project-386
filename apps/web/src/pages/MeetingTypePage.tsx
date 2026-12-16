import type { Booking, MeetingType, SlotDay } from '@booking/api-client';
import {
  Alert,
  Anchor,
  Badge,
  Button,
  Container,
  Group,
  Loader,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { bookingsCreate, meetingTypesRead, meetingTypesSlots } from '../api';

type LoadState = 'loading' | 'ready' | 'not-found' | 'error';
type SlotsLoadState = 'loading' | 'ready' | 'error';
type BookingState = 'idle' | 'submitting';

const OWNER_TIME_ZONE = 'Europe/Moscow';
const MINUTE_MS = 60_000;

const dayFormatter = new Intl.DateTimeFormat('ru-RU', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'long',
});

const ownerDateFormatter = new Intl.DateTimeFormat('ru-RU', {
  timeZone: OWNER_TIME_ZONE,
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const weekdayFormatter = new Intl.DateTimeFormat('ru-RU', {
  timeZone: 'UTC',
  weekday: 'short',
});

const timeFormatter = new Intl.DateTimeFormat('ru-RU', {
  timeZone: OWNER_TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function calendarDate(date: string): Date {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function dayLabel(date: string): string {
  return dayFormatter.format(calendarDate(date));
}

function weekdayLabel(date: string): string {
  return weekdayFormatter.format(calendarDate(date));
}

function timeLabel(instant: string): string {
  return timeFormatter.format(new Date(instant));
}

function slotLabel(start: string, durationMinutes: number): string {
  const end = new Date(Date.parse(start) + durationMinutes * MINUTE_MS).toISOString();
  return `${timeLabel(start)}–${timeLabel(end)}`;
}

export function MeetingTypePage() {
  const { typeId } = useParams();
  const [meetingType, setMeetingType] = useState<MeetingType>();
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [days, setDays] = useState<SlotDay[]>([]);
  const [slotsLoadState, setSlotsLoadState] = useState<SlotsLoadState>('loading');
  const [selectedDate, setSelectedDate] = useState<string>();
  const [selectedStart, setSelectedStart] = useState<string>();
  const [bookingState, setBookingState] = useState<BookingState>('idle');
  const [bookingError, setBookingError] = useState<string>();
  const [booked, setBooked] = useState<Booking>();

  useEffect(() => {
    let active = true;

    setLoadState('loading');
    setSlotsLoadState('loading');
    setMeetingType(undefined);
    setDays([]);
    setSelectedDate(undefined);
    setSelectedStart(undefined);
    setBookingError(undefined);
    setBooked(undefined);
    setBookingState('idle');

    void (async () => {
      try {
        const { data, error, response } = await meetingTypesRead({ path: { id: typeId ?? '' } });

        if (!active) {
          return;
        }

        if (!data) {
          setLoadState(error && response?.status === 404 ? 'not-found' : 'error');
          return;
        }

        setMeetingType(data);
        setLoadState('ready');

        let slotsResult;
        try {
          slotsResult = await meetingTypesSlots({ path: { id: data.id } });
        } catch {
          if (active) {
            setSlotsLoadState('error');
          }
          return;
        }

        if (!active) {
          return;
        }

        if (!slotsResult.data) {
          setSlotsLoadState('error');
          return;
        }

        setDays(slotsResult.data.days);
        setSlotsLoadState('ready');
        setSelectedDate(slotsResult.data.days.find((day) => day.starts.length > 0)?.date);
      } catch {
        if (active) {
          setLoadState('error');
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [typeId]);

  async function refreshSlots(id: string, keptDate?: string) {
    setSlotsLoadState('loading');

    try {
      const { data } = await meetingTypesSlots({ path: { id } });

      if (!data) {
        setSlotsLoadState('error');
        return;
      }

      setDays(data.days);
      setSlotsLoadState('ready');
      setSelectedDate((current) => {
        const preferred = keptDate ?? current;

        if (preferred && data.days.some((day) => day.date === preferred)) {
          return preferred;
        }

        return data.days.find((day) => day.starts.length > 0)?.date;
      });
    } catch {
      setSlotsLoadState('error');
    }
  }

  async function handleBook() {
    if (!meetingType || !selectedStart) {
      return;
    }

    setBookingError(undefined);
    setBookingState('submitting');
    const keptDate = selectedDate;

    try {
      const { data, error, response } = await bookingsCreate({
        body: { typeId: meetingType.id, start: selectedStart },
      });

      if (data) {
        setBooked(data);
        setSelectedStart(undefined);
        setBookingState('idle');
        return;
      }

      if (error?.code === 'slot_taken' || response?.status === 409) {
        setBookingError('Это время уже занято, выберите другой слот');
        setSelectedStart(undefined);
        setBookingState('idle');
        await refreshSlots(meetingType.id, keptDate);
        return;
      }

      if (response?.status === 404) {
        setLoadState('not-found');
        setBookingState('idle');
        return;
      }

      setBookingError('Не удалось создать бронь');
      setBookingState('idle');
    } catch {
      setBookingError('Не удалось создать бронь');
      setBookingState('idle');
    }
  }

  async function handleBookAgain() {
    if (!meetingType) {
      return;
    }

    const keptDate = selectedDate;
    setBooked(undefined);
    setBookingError(undefined);
    setSelectedStart(undefined);
    await refreshSlots(meetingType.id, keptDate);
  }

  const selectedDay = days.find((day) => day.date === selectedDate);
  const hasAnyStarts = days.some((day) => day.starts.length > 0);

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
        {loadState === 'ready' &&
          meetingType &&
          (booked ? (
            <Stack gap="md">
              <Title order={1}>Вы записаны</Title>
              <Text fw={600}>{meetingType.name}</Text>
              <Text>{ownerDateFormatter.format(new Date(booked.start))}</Text>
              <Text>{`${timeLabel(booked.start)}–${timeLabel(booked.end)} (Europe/Moscow)`}</Text>
              <Group>
                <Button onClick={handleBookAgain}>Записаться ещё</Button>
                <Button component={Link} to="/" variant="default">
                  На главную
                </Button>
              </Group>
            </Stack>
          ) : (
            <>
              <Title order={1}>{meetingType.name}</Title>
              <Text c="dimmed">{meetingType.description}</Text>
              <Badge variant="light" w="fit-content">{`${meetingType.durationMinutes} мин`}</Badge>

              {slotsLoadState === 'loading' && (
                <Loader size="sm" aria-label="Загрузка свободных стартов" />
              )}
              {slotsLoadState === 'error' && (
                <Text c="red">Не удалось загрузить свободные старты</Text>
              )}
              {slotsLoadState === 'ready' && (
                <>
                  <Title order={2} size="h4">
                    Выберите день
                  </Title>
                  {!hasAnyStarts && (
                    <Text c="dimmed">В ближайшие 14 дней нет свободных стартов</Text>
                  )}
                  <SimpleGrid cols={7} spacing="xs">
                    {days.map((day) => {
                      const isSelected = day.date === selectedDate;
                      const isDisabled = day.starts.length === 0;

                      return (
                        <Button
                          key={day.date}
                          variant={isSelected ? 'filled' : 'default'}
                          disabled={isDisabled}
                          aria-pressed={isSelected}
                          aria-label={dayLabel(day.date)}
                          onClick={() => {
                            setSelectedDate(day.date);
                            setSelectedStart(undefined);
                          }}
                          h="auto"
                          py="xs"
                          px={4}
                        >
                          <Stack gap={0} align="center">
                            <Text size="xs" tt="uppercase">
                              {weekdayLabel(day.date)}
                            </Text>
                            <Text size="sm">{dayLabel(day.date)}</Text>
                          </Stack>
                        </Button>
                      );
                    })}
                  </SimpleGrid>

                  {selectedDay && selectedDay.starts.length > 0 && (
                    <>
                      <Title order={2} size="h4">
                        Свободные старты
                      </Title>
                      <Text size="xs" c="dimmed">
                        Время указано в Europe/Moscow
                      </Text>
                      <SimpleGrid cols={{ base: 2, sm: 3 }} spacing="xs">
                        {selectedDay.starts.map((start) => (
                          <Button
                            key={start}
                            variant={start === selectedStart ? 'filled' : 'default'}
                            aria-pressed={start === selectedStart}
                            onClick={() => setSelectedStart(start)}
                          >
                            {slotLabel(start, meetingType.durationMinutes)}
                          </Button>
                        ))}
                      </SimpleGrid>
                    </>
                  )}

                  {bookingError && <Alert color="red">{bookingError}</Alert>}

                  <Button
                    onClick={handleBook}
                    loading={bookingState === 'submitting'}
                    disabled={!selectedStart}
                    w="fit-content"
                  >
                    Забронировать
                  </Button>
                </>
              )}

              <Anchor component={Link} to="/booking" w="fit-content">
                К списку видов брони
              </Anchor>
            </>
          ))}
      </Stack>
    </Container>
  );
}

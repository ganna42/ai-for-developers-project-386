import type { Booking, MeetingType, SlotDay, SlotsResponse } from '@booking/api-client';

const OWNER_TIME_ZONE = 'Europe/Moscow';
const WORKDAY_START_MINUTES = 9 * 60;
const WORKDAY_END_MINUTES = 18 * 60;
const SLOT_STEP_MINUTES = 15;
const WINDOW_DAYS = 14;
const MINUTE_MS = 60_000;

type WallClock = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

const ownerClockFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: OWNER_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

function ownerWallClock(instant: Date): WallClock {
  const parts = new Map(
    ownerClockFormatter.formatToParts(instant).map((part) => [part.type, part.value]),
  );

  return {
    year: Number(parts.get('year')),
    month: Number(parts.get('month')),
    day: Number(parts.get('day')),
    hour: Number(parts.get('hour')),
    minute: Number(parts.get('minute')),
    second: Number(parts.get('second')),
  };
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function dateKey(clock: WallClock): string {
  return `${clock.year}-${pad(clock.month)}-${pad(clock.day)}`;
}

function parseDateKey(date: string): WallClock {
  const [year, month, day] = date.split('-').map(Number);

  return { year, month, day, hour: 0, minute: 0, second: 0 };
}

function addDays(date: string, days: number): string {
  const { year, month, day } = parseDateKey(date);
  const shifted = new Date(Date.UTC(year, month - 1, day + days));

  return shifted.toISOString().slice(0, 10);
}

function weekday(date: string): number {
  return new Date(`${date}T00:00:00.000Z`).getUTCDay();
}

function ownerInstant(date: string, minutesFromMidnight: number): Date {
  const { year, month, day } = parseDateKey(date);
  const naive = Date.UTC(
    year,
    month - 1,
    day,
    Math.floor(minutesFromMidnight / 60),
    minutesFromMidnight % 60,
  );
  const wallClock = ownerWallClock(new Date(naive));
  const wallClockAsUtc = Date.UTC(
    wallClock.year,
    wallClock.month - 1,
    wallClock.day,
    wallClock.hour,
    wallClock.minute,
    wallClock.second,
  );

  return new Date(naive - (wallClockAsUtc - naive));
}

export function bookingStartValidationError(
  start: Date,
  durationMinutes: number,
  now: Date,
): string | null {
  const startMs = start.getTime();

  if (Number.isNaN(startMs)) {
    return 'Некорректное время старта';
  }

  const startClock = ownerWallClock(start);
  const onGrid =
    start.getUTCMilliseconds() === 0 &&
    startClock.second === 0 &&
    startClock.minute % SLOT_STEP_MINUTES === 0;

  if (!onGrid) {
    return 'Старт должен быть на сетке 15 минут';
  }

  if (startMs < now.getTime()) {
    return 'Нельзя забронировать время в прошлом';
  }

  const today = dateKey(ownerWallClock(now));
  const lastDay = addDays(today, WINDOW_DAYS - 1);
  const startDate = dateKey(startClock);

  if (startDate < today || startDate > lastDay) {
    return 'Старт вне окна записи на 14 дней';
  }

  const dayOfWeek = weekday(startDate);
  const startMinutes = startClock.hour * 60 + startClock.minute;

  if (dayOfWeek === 0 || dayOfWeek === 6 || startMinutes < WORKDAY_START_MINUTES) {
    return 'Старт вне рабочих часов';
  }

  const endClock = ownerWallClock(new Date(startMs + durationMinutes * MINUTE_MS));
  const endMinutes = endClock.hour * 60 + endClock.minute;

  if (dateKey(endClock) !== startDate || endMinutes > WORKDAY_END_MINUTES) {
    return 'Слот должен целиком помещаться в рабочие часы';
  }

  return null;
}

export function intervalsOverlap(
  firstStart: number,
  firstEnd: number,
  secondStart: number,
  secondEnd: number,
): boolean {
  return firstStart < secondEnd && secondStart < firstEnd;
}

export function slotsForMeetingType(
  meetingType: MeetingType,
  options: { bookings: Booking[]; now: Date },
): SlotsResponse {
  const nowMs = options.now.getTime();
  const today = dateKey(ownerWallClock(options.now));
  const busy = options.bookings.map((booking) => ({
    start: Date.parse(booking.start),
    end: Date.parse(booking.end),
  }));
  const days: SlotDay[] = [];

  for (let offset = 0; offset < WINDOW_DAYS; offset += 1) {
    const date = addDays(today, offset);
    const starts: string[] = [];
    const dayOfWeek = weekday(date);

    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      for (
        let minute = WORKDAY_START_MINUTES;
        minute + meetingType.durationMinutes <= WORKDAY_END_MINUTES;
        minute += SLOT_STEP_MINUTES
      ) {
        const start = ownerInstant(date, minute);
        const startMs = start.getTime();
        const endMs = startMs + meetingType.durationMinutes * MINUTE_MS;

        if (startMs < nowMs) {
          continue;
        }

        if (busy.some((interval) => intervalsOverlap(startMs, endMs, interval.start, interval.end))) {
          continue;
        }

        starts.push(start.toISOString());
      }
    }

    days.push({ date, starts });
  }

  return { days };
}

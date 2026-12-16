import {
  zMeetingTypesSlotsResponse,
  zNotFoundError,
  type Booking,
  type MeetingType,
} from '@booking/api-client';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app';

const meetingTypes: MeetingType[] = [
  {
    id: 'intro-call',
    name: 'Знакомство',
    description: 'Короткий разговор о задачах',
    durationMinutes: 30,
  },
  {
    id: 'deep-dive',
    name: 'Разбор',
    description: 'Подробная консультация',
    durationMinutes: 60,
  },
];

// Wednesday, 10:30 in Europe/Moscow.
const now = new Date('2026-03-04T07:30:00.000Z');

let closeApp: (() => Promise<void>) | undefined;

async function startServer(options: { bookings?: Booking[] } = {}): Promise<string> {
  const app = buildApp({
    meetingTypes,
    bookings: options.bookings ?? [],
    now: () => now,
  });
  await app.listen({ host: '127.0.0.1', port: 0 });
  closeApp = () => app.close();

  const address = app.server.address() as AddressInfo;
  return `http://127.0.0.1:${address.port}`;
}

async function fetchSlots(baseUrl: string, typeId: string) {
  const response = await fetch(`${baseUrl}/meeting-types/${typeId}/slots`);
  return { response, body: zMeetingTypesSlotsResponse.parse(await response.json()) };
}

afterEach(async () => {
  await closeApp?.();
  closeApp = undefined;
});

describe('GET /meeting-types/{id}/slots', () => {
  it('returns 14 calendar days from today, skipping weekends and past starts', async () => {
    const baseUrl = await startServer();

    const { response, body } = await fetchSlots(baseUrl, 'intro-call');

    expect(response.status).toBe(200);
    expect(body.days).toHaveLength(14);
    expect(body.days.map((day) => day.date)).toEqual([
      '2026-03-04',
      '2026-03-05',
      '2026-03-06',
      '2026-03-07',
      '2026-03-08',
      '2026-03-09',
      '2026-03-10',
      '2026-03-11',
      '2026-03-12',
      '2026-03-13',
      '2026-03-14',
      '2026-03-15',
      '2026-03-16',
      '2026-03-17',
    ]);

    const byDate = new Map(body.days.map((day) => [day.date, day.starts]));
    expect(byDate.get('2026-03-07')).toEqual([]);
    expect(byDate.get('2026-03-08')).toEqual([]);
    expect(byDate.get('2026-03-14')).toEqual([]);
    expect(byDate.get('2026-03-15')).toEqual([]);

    // Today in Moscow is 10:30, so earlier starts are not offered.
    expect(byDate.get('2026-03-04')?.at(0)).toBe('2026-03-04T07:30:00.000Z');
    expect(byDate.get('2026-03-04')?.at(-1)).toBe('2026-03-04T14:30:00.000Z');
    expect(byDate.get('2026-03-04')).toHaveLength(29);

    // A full working day starts at 09:00 Moscow and the last 30-minute start is 17:30.
    expect(byDate.get('2026-03-05')?.at(0)).toBe('2026-03-05T06:00:00.000Z');
    expect(byDate.get('2026-03-05')?.at(-1)).toBe('2026-03-05T14:30:00.000Z');
    expect(byDate.get('2026-03-05')).toHaveLength(35);
  });

  it('offers starts on a 15-minute grid only when the whole slot fits working hours', async () => {
    const baseUrl = await startServer();

    const { body } = await fetchSlots(baseUrl, 'deep-dive');
    const thursday = body.days.find((day) => day.date === '2026-03-05');
    const starts = thursday?.starts ?? [];

    expect(starts).toHaveLength(33);
    expect(starts.at(0)).toBe('2026-03-05T06:00:00.000Z');
    expect(starts.at(-1)).toBe('2026-03-05T14:00:00.000Z');
    expect(starts).not.toContain('2026-03-05T14:15:00.000Z');

    const timestamps = starts.map((start) => Date.parse(start));
    for (let index = 1; index < timestamps.length; index += 1) {
      expect(timestamps[index] - timestamps[index - 1]).toBe(15 * 60 * 1000);
    }
  });

  it('excludes starts that overlap a booking and allows adjacent starts', async () => {
    const baseUrl = await startServer({
      bookings: [
        {
          id: 'booking-1',
          typeId: 'deep-dive',
          start: '2026-03-05T06:00:00.000Z',
          end: '2026-03-05T07:00:00.000Z',
        },
      ],
    });

    const { body } = await fetchSlots(baseUrl, 'intro-call');
    const thursday = body.days.find((day) => day.date === '2026-03-05');
    const starts = thursday?.starts ?? [];

    expect(starts).not.toContain('2026-03-05T06:00:00.000Z');
    expect(starts).not.toContain('2026-03-05T06:15:00.000Z');
    expect(starts).not.toContain('2026-03-05T06:30:00.000Z');
    expect(starts).not.toContain('2026-03-05T06:45:00.000Z');
    expect(starts).toContain('2026-03-05T07:00:00.000Z');
    expect(starts).toHaveLength(31);
  });

  it('responds with 404 and meeting_type_not_found for an unknown id', async () => {
    const baseUrl = await startServer();

    const response = await fetch(`${baseUrl}/meeting-types/unknown-type/slots`);

    expect(response.status).toBe(404);
    const body = zNotFoundError.parse(await response.json());
    expect(body.code).toBe('meeting_type_not_found');
    expect(body.message).not.toBe('');
  });
});

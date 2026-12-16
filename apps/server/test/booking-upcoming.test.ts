import { zBookingsUpcomingResponse, type Booking, type MeetingType } from '@booking/api-client';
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

async function startServer(bookings: Booking[]): Promise<string> {
  const app = buildApp({ meetingTypes, bookings, now: () => now });
  await app.listen({ host: '127.0.0.1', port: 0 });
  closeApp = () => app.close();

  const address = app.server.address() as AddressInfo;
  return `http://127.0.0.1:${address.port}`;
}

afterEach(async () => {
  await closeApp?.();
  closeApp = undefined;
});

describe('GET /bookings/upcoming', () => {
  it('returns only bookings starting at or after now, sorted by start', async () => {
    const baseUrl = await startServer([
      {
        id: 'past',
        typeId: 'intro-call',
        start: '2026-03-04T06:00:00.000Z',
        end: '2026-03-04T06:30:00.000Z',
      },
      {
        id: 'at-now',
        typeId: 'intro-call',
        start: '2026-03-04T07:30:00.000Z',
        end: '2026-03-04T08:00:00.000Z',
      },
      {
        id: 'later',
        typeId: 'deep-dive',
        start: '2026-03-05T08:00:00.000Z',
        end: '2026-03-05T09:00:00.000Z',
      },
      {
        id: 'earlier',
        typeId: 'intro-call',
        start: '2026-03-04T08:00:00.000Z',
        end: '2026-03-04T08:30:00.000Z',
      },
    ]);

    const response = await fetch(`${baseUrl}/bookings/upcoming`);

    expect(response.status).toBe(200);
    const body = zBookingsUpcomingResponse.parse(await response.json());
    expect(body.map((booking) => booking.id)).toEqual(['at-now', 'earlier', 'later']);
  });

  it('returns an empty list when there are no upcoming bookings', async () => {
    const baseUrl = await startServer([
      {
        id: 'past',
        typeId: 'intro-call',
        start: '2026-03-04T06:00:00.000Z',
        end: '2026-03-04T06:30:00.000Z',
      },
    ]);

    const response = await fetch(`${baseUrl}/bookings/upcoming`);

    expect(response.status).toBe(200);
    expect(zBookingsUpcomingResponse.parse(await response.json())).toEqual([]);
  });
});

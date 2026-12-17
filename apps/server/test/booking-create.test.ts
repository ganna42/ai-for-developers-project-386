import {
  zBooking,
  zBookingsCreateResponse,
  zConflictError,
  zNotFoundError,
  zValidationError,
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

async function postBooking(baseUrl: string, body: unknown): Promise<Response> {
  return fetch(`${baseUrl}/bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

afterEach(async () => {
  await closeApp?.();
  closeApp = undefined;
});

describe('POST /bookings', () => {
  it('creates a booking with a generated UUID and removes the slot from availability', async () => {
    const baseUrl = await startServer();

    const response = await postBooking(baseUrl, {
      typeId: 'intro-call',
      start: '2026-03-04T07:30:00.000Z',
    });

    expect(response.status).toBe(201);
    const booking = zBookingsCreateResponse.parse(await response.json());
    expect(booking.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    );
    expect(booking).toEqual({
      id: booking.id,
      typeId: 'intro-call',
      start: '2026-03-04T07:30:00.000Z',
      end: '2026-03-04T08:00:00.000Z',
    });

    const slotsResponse = await fetch(`${baseUrl}/meeting-types/intro-call/slots`);
    const slots = (await slotsResponse.json()) as {
      days: { date: string; starts: string[] }[];
    };
    const today = slots.days.find((day) => day.date === '2026-03-04');
    expect(today?.starts).not.toContain('2026-03-04T07:30:00.000Z');
  });

  it('rejects overlaps between different meeting types and allows adjacency', async () => {
    const baseUrl = await startServer({
      bookings: [
        {
          id: 'booking-1',
          typeId: 'deep-dive',
          start: '2026-03-05T07:00:00.000Z',
          end: '2026-03-05T08:00:00.000Z',
        },
      ],
    });

    const before = await postBooking(baseUrl, {
      typeId: 'intro-call',
      start: '2026-03-05T06:30:00.000Z',
    });
    expect(before.status).toBe(201);
    zBookingsCreateResponse.parse(await before.json());

    const overlapping = await postBooking(baseUrl, {
      typeId: 'intro-call',
      start: '2026-03-05T07:30:00.000Z',
    });
    expect(overlapping.status).toBe(409);
    const conflict = zConflictError.parse(await overlapping.json());
    expect(conflict.code).toBe('slot_taken');
    expect(conflict.message).toBe('Это время уже занято, выберите другой слот');

    const after = await postBooking(baseUrl, {
      typeId: 'intro-call',
      start: '2026-03-05T08:00:00.000Z',
    });
    expect(after.status).toBe(201);
    zBookingsCreateResponse.parse(await after.json());
  });

  it('rejects partial overlaps between meetings of different durations', async () => {
    const baseUrl = await startServer({
      bookings: [
        {
          id: 'booking-short',
          typeId: 'intro-call',
          start: '2026-03-05T06:00:00.000Z',
          end: '2026-03-05T06:30:00.000Z',
        },
        {
          id: 'booking-long',
          typeId: 'deep-dive',
          start: '2026-03-05T09:00:00.000Z',
          end: '2026-03-05T10:00:00.000Z',
        },
      ],
    });

    const overlappingCases = [
      { typeId: 'deep-dive', start: '2026-03-05T06:15:00.000Z' },
      { typeId: 'intro-call', start: '2026-03-05T09:45:00.000Z' },
    ];

    for (const body of overlappingCases) {
      const response = await postBooking(baseUrl, body);

      expect(response.status).toBe(409);
      const conflict = zConflictError.parse(await response.json());
      expect(conflict.code).toBe('slot_taken');
      expect(conflict.message).toBe('Это время уже занято, выберите другой слот');
    }
  });

  it('responds with 404 and meeting_type_not_found for an unknown type', async () => {
    const baseUrl = await startServer();

    const response = await postBooking(baseUrl, {
      typeId: 'unknown-type',
      start: '2026-03-05T06:00:00.000Z',
    });

    expect(response.status).toBe(404);
    const body = zNotFoundError.parse(await response.json());
    expect(body.code).toBe('meeting_type_not_found');
  });

  it.each([
    ['off the 15-minute grid', '2026-03-05T06:07:00.000Z'],
    ['in the past', '2026-03-04T06:00:00.000Z'],
    ['outside the 14-day window', '2026-03-18T06:00:00.000Z'],
    ['on a weekend', '2026-03-07T06:00:00.000Z'],
    ['before working hours', '2026-03-05T05:45:00.000Z'],
    ['so the slot ends after working hours', '2026-03-05T14:45:00.000Z'],
  ])('rejects a start %s with 422', async (_case, start) => {
    const baseUrl = await startServer();

    const response = await postBooking(baseUrl, { typeId: 'deep-dive', start });

    expect(response.status).toBe(422);
    const body = zValidationError.parse(await response.json());
    expect(body.code).toBe('validation_failed');
    expect(body.details).toContainEqual(expect.objectContaining({ path: 'start' }));
  });

  it('rejects a missing start with 422 and a validation detail', async () => {
    const baseUrl = await startServer();

    const response = await postBooking(baseUrl, { typeId: 'intro-call' });

    expect(response.status).toBe(422);
    const body = zValidationError.parse(await response.json());
    expect(body.details).toContainEqual(expect.objectContaining({ path: 'start' }));
  });

  it('creates exactly one booking for concurrent requests to the same slot', async () => {
    const baseUrl = await startServer();
    const body = { typeId: 'intro-call', start: '2026-03-05T06:00:00.000Z' };

    const responses = await Promise.all(
      Array.from({ length: 5 }, () => postBooking(baseUrl, body)),
    );

    const statuses = responses.map((response) => response.status).sort();
    expect(statuses).toEqual([201, 409, 409, 409, 409]);

    for (const response of responses) {
      if (response.status === 201) {
        zBooking.parse(await response.json());
      } else {
        const conflict = zConflictError.parse(await response.json());
        expect(conflict.code).toBe('slot_taken');
      }
    }
  });
});

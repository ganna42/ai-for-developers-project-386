import { zMeetingTypesListResponse, type MeetingType } from '@booking/api-client';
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

let closeApp: (() => Promise<void>) | undefined;

async function startServer(seed: MeetingType[]): Promise<string> {
  const app = buildApp({ meetingTypes: seed });
  await app.listen({ host: '127.0.0.1', port: 0 });
  closeApp = () => app.close();

  const address = app.server.address() as AddressInfo;
  return `http://127.0.0.1:${address.port}`;
}

afterEach(async () => {
  await closeApp?.();
  closeApp = undefined;
});

describe('GET /meeting-types', () => {
  it('responds with 200 and an empty list for an empty store', async () => {
    const baseUrl = await startServer([]);

    const response = await fetch(`${baseUrl}/meeting-types`);

    expect(response.status).toBe(200);
    expect(zMeetingTypesListResponse.parse(await response.json())).toEqual([]);
  });

  it('returns meeting types in creation order', async () => {
    const baseUrl = await startServer(meetingTypes);

    const response = await fetch(`${baseUrl}/meeting-types`);

    expect(response.status).toBe(200);
    expect(zMeetingTypesListResponse.parse(await response.json())).toEqual(meetingTypes);
  });
});

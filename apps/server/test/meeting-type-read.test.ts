import { zMeetingTypesReadResponse, zNotFoundError, type MeetingType } from '@booking/api-client';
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

describe('GET /meeting-types/{id}', () => {
  it('responds with 200 and the meeting type with the requested id', async () => {
    const baseUrl = await startServer(meetingTypes);

    const response = await fetch(`${baseUrl}/meeting-types/deep-dive`);

    expect(response.status).toBe(200);
    expect(zMeetingTypesReadResponse.parse(await response.json())).toEqual({
      id: 'deep-dive',
      name: 'Разбор',
      description: 'Подробная консультация',
      durationMinutes: 60,
    });
  });

  it('responds with 404 and meeting_type_not_found for an unknown id', async () => {
    const baseUrl = await startServer(meetingTypes);

    const response = await fetch(`${baseUrl}/meeting-types/unknown-type`);

    expect(response.status).toBe(404);
    const body = zNotFoundError.parse(await response.json());
    expect(body.code).toBe('meeting_type_not_found');
    expect(body.message).not.toBe('');
  });
});

import {
  zConflictError,
  zMeetingTypesCreateResponse,
  zMeetingTypesListResponse,
  zValidationError,
  type MeetingType,
} from '@booking/api-client';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app';

const existingMeetingType: MeetingType = {
  id: 'intro-call',
  name: 'Знакомство',
  description: 'Короткий разговор о задачах',
  durationMinutes: 30,
};

let closeApp: (() => Promise<void>) | undefined;

async function startServer(seed: MeetingType[] = []): Promise<string> {
  const app = buildApp({ meetingTypes: seed });
  await app.listen({ host: '127.0.0.1', port: 0 });
  closeApp = () => app.close();

  const address = app.server.address() as AddressInfo;
  return `http://127.0.0.1:${address.port}`;
}

async function createMeetingType(baseUrl: string, body: unknown): Promise<Response> {
  return fetch(`${baseUrl}/meeting-types`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

afterEach(async () => {
  await closeApp?.();
  closeApp = undefined;
});

describe('POST /meeting-types', () => {
  it('responds with 201 and the created meeting type', async () => {
    const baseUrl = await startServer();

    const response = await createMeetingType(baseUrl, {
      id: 'deep-dive',
      name: 'Разбор',
      description: 'Подробная консультация',
      durationMinutes: 60,
    });

    expect(response.status).toBe(201);
    expect(zMeetingTypesCreateResponse.parse(await response.json())).toEqual({
      id: 'deep-dive',
      name: 'Разбор',
      description: 'Подробная консультация',
      durationMinutes: 60,
    });
  });

  it('accepts ids with letters only and digits only', async () => {
    const baseUrl = await startServer();

    for (const id of ['consultation', '12345']) {
      const response = await createMeetingType(baseUrl, {
        id,
        name: 'Разбор',
        description: 'Подробная консультация',
        durationMinutes: 60,
      });

      expect(response.status).toBe(201);
      expect(zMeetingTypesCreateResponse.parse(await response.json()).id).toBe(id);
    }
  });

  it('adds the created meeting type to the list in creation order', async () => {
    const baseUrl = await startServer([existingMeetingType]);

    await createMeetingType(baseUrl, {
      id: 'deep-dive',
      name: 'Разбор',
      description: 'Подробная консультация',
      durationMinutes: 60,
    });

    const response = await fetch(`${baseUrl}/meeting-types`);

    expect(response.status).toBe(200);
    expect(zMeetingTypesListResponse.parse(await response.json())).toEqual([
      existingMeetingType,
      {
        id: 'deep-dive',
        name: 'Разбор',
        description: 'Подробная консультация',
        durationMinutes: 60,
      },
    ]);
  });

  it('responds with 409 when the id is already taken', async () => {
    const baseUrl = await startServer([existingMeetingType]);

    const response = await createMeetingType(baseUrl, {
      id: 'intro-call',
      name: 'Другое знакомство',
      description: 'Ещё один короткий разговор',
      durationMinutes: 15,
    });

    expect(response.status).toBe(409);
    expect(zConflictError.parse(await response.json())).toEqual({
      code: 'meeting_type_id_taken',
      message: expect.any(String),
    });
  });

  it('does not add a duplicate meeting type to the list', async () => {
    const baseUrl = await startServer([existingMeetingType]);

    await createMeetingType(baseUrl, {
      id: 'intro-call',
      name: 'Другое знакомство',
      description: 'Ещё один короткий разговор',
      durationMinutes: 15,
    });

    const response = await fetch(`${baseUrl}/meeting-types`);

    expect(zMeetingTypesListResponse.parse(await response.json())).toEqual([existingMeetingType]);
  });

  it('responds with 422 and details for an invalid id', async () => {
    const baseUrl = await startServer();

    const response = await createMeetingType(baseUrl, {
      id: 'Intro Call',
      name: 'Разбор',
      description: 'Подробная консультация',
      durationMinutes: 60,
    });

    expect(response.status).toBe(422);
    const body = zValidationError.parse(await response.json());
    expect(body.code).toBe('validation_failed');
    expect(body.details).toEqual([{ path: 'id', message: expect.any(String) }]);
  });

  it('responds with 422 and details for empty name and description', async () => {
    const baseUrl = await startServer();

    const response = await createMeetingType(baseUrl, {
      id: 'deep-dive',
      name: '',
      description: '',
      durationMinutes: 60,
    });

    expect(response.status).toBe(422);
    const body = zValidationError.parse(await response.json());
    expect(body.details.map(({ path }) => path).sort()).toEqual(['description', 'name']);
  });

  it('responds with 422 and details for a duration outside 1–480', async () => {
    const baseUrl = await startServer();

    for (const durationMinutes of [0, 481, 30.5]) {
      const response = await createMeetingType(baseUrl, {
        id: 'deep-dive',
        name: 'Разбор',
        description: 'Подробная консультация',
        durationMinutes,
      });

      expect(response.status).toBe(422);
      const body = zValidationError.parse(await response.json());
      expect(body.details).toEqual([{ path: 'durationMinutes', message: expect.any(String) }]);
    }
  });

  it('does not add an invalid meeting type to the list', async () => {
    const baseUrl = await startServer();

    await createMeetingType(baseUrl, {
      id: 'deep-dive',
      name: '',
      description: 'Подробная консультация',
      durationMinutes: 60,
    });

    const response = await fetch(`${baseUrl}/meeting-types`);

    expect(zMeetingTypesListResponse.parse(await response.json())).toEqual([]);
  });
});

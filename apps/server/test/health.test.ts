import { zHealthResponse } from '@booking/api-client';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app';

const app = buildApp();
let baseUrl: string;

beforeAll(async () => {
  await app.listen({ host: '127.0.0.1', port: 0 });

  const address = app.server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${address.port}`;
});

afterAll(async () => {
  await app.close();
});

describe('GET /health', () => {
  it('responds with 200 and matches the contract', async () => {
    const response = await fetch(`${baseUrl}/health`);

    expect(response.status).toBe(200);

    const body = zHealthResponse.parse(await response.json());
    expect(body).toEqual({ status: 'ok' });
  });
});

import type { AddressInfo } from 'node:net';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app';

const webRoot = mkdtempSync(join(tmpdir(), 'booking-web-'));
writeFileSync(join(webRoot, 'index.html'), '<!doctype html><div id="root"></div>');

const app = buildApp({ webRoot });
let baseUrl: string;

beforeAll(async () => {
  await app.listen({ host: '127.0.0.1', port: 0 });

  const address = app.server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${address.port}`;
});

afterAll(async () => {
  await app.close();
  rmSync(webRoot, { recursive: true, force: true });
});

describe('web static serving', () => {
  it('serves the SPA entry point at the root and on client routes', async () => {
    for (const path of ['/', '/booking', '/booking/demo', '/admin/meeting-types', '/admin/bookings']) {
      const response = await fetch(`${baseUrl}${path}`);

      expect(response.status).toBe(200);
      expect(response.headers.get('content-type')).toContain('text/html');
      expect(await response.text()).toContain('<div id="root"></div>');
    }
  });

  it('keeps API routes and unknown API paths as JSON', async () => {
    const health = await fetch(`${baseUrl}/health`);

    expect(health.status).toBe(200);
    expect(await health.json()).toEqual({ status: 'ok' });

    const unknownApi = await fetch(`${baseUrl}/meeting-types/unknown/slots?x=1`);

    expect(unknownApi.status).toBe(404);
    expect(unknownApi.headers.get('content-type')).toContain('application/json');
  });

  it('does not replace missing static files with index.html', async () => {
    const missingAsset = await fetch(`${baseUrl}/assets/missing.js`);

    expect(missingAsset.status).toBe(404);
    expect(missingAsset.headers.get('content-type')).toContain('application/json');
  });
});

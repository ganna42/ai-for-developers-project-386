import type { HealthResponse } from '@booking/api-client';
import Fastify, { type FastifyInstance } from 'fastify';

export type BuildAppOptions = {
  logger?: boolean;
};

export function buildApp(options: BuildAppOptions = {}): FastifyInstance {
  const app = Fastify({ logger: options.logger ?? false });

  app.get('/health', async (): Promise<HealthResponse> => ({ status: 'ok' }));

  return app;
}

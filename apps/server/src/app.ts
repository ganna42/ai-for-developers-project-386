import type { HealthResponse, MeetingType } from '@booking/api-client';
import Fastify, { type FastifyInstance } from 'fastify';

export type BuildAppOptions = {
  logger?: boolean;
  meetingTypes?: MeetingType[];
};

export function buildApp(options: BuildAppOptions = {}): FastifyInstance {
  const app = Fastify({ logger: options.logger ?? false });
  const meetingTypes = [...(options.meetingTypes ?? [])];

  app.get('/health', async (): Promise<HealthResponse> => ({ status: 'ok' }));
  app.get('/meeting-types', async (): Promise<MeetingType[]> => meetingTypes);

  return app;
}

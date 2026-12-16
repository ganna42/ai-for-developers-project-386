import type { HealthResponse, MeetingType, NotFoundError } from '@booking/api-client';
import Fastify, { type FastifyInstance } from 'fastify';

export type BuildAppOptions = {
  logger?: boolean;
  meetingTypes?: MeetingType[];
};

type MeetingTypeParams = {
  id: string;
};

export function buildApp(options: BuildAppOptions = {}): FastifyInstance {
  const app = Fastify({ logger: options.logger ?? false });
  const meetingTypes = [...(options.meetingTypes ?? [])];

  app.get('/health', async (): Promise<HealthResponse> => ({ status: 'ok' }));
  app.get('/meeting-types', async (): Promise<MeetingType[]> => meetingTypes);

  app.get<{ Params: MeetingTypeParams }>('/meeting-types/:id', async (request, reply) => {
    const meetingType = meetingTypes.find((candidate) => candidate.id === request.params.id);

    if (!meetingType) {
      const notFound: NotFoundError = {
        code: 'meeting_type_not_found',
        message: 'Meeting type not found',
      };

      return reply.status(404).send(notFound);
    }

    return meetingType;
  });

  return app;
}

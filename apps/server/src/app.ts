import {
  zBookingsCreateBody,
  zMeetingTypesCreateBody,
  type Booking,
  type ConflictError,
  type HealthResponse,
  type MeetingType,
  type NotFoundError,
  type SlotsResponse,
  type ValidationDetail,
  type ValidationError,
} from '@booking/api-client';
import fastifyStatic from '@fastify/static';
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { extname } from 'node:path';
import Fastify, { type FastifyInstance } from 'fastify';
import { bookingStartValidationError, intervalsOverlap, slotsForMeetingType } from './slots';

export type BuildAppOptions = {
  logger?: boolean;
  meetingTypes?: MeetingType[];
  bookings?: Booking[];
  now?: () => Date;
  webRoot?: string;
};

const apiPrefixes = ['/health', '/meeting-types', '/bookings'];

function isApiPath(path: string): boolean {
  return apiPrefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

type MeetingTypeParams = {
  id: string;
};

const fieldValidationMessages: Record<string, string> = {
  id: 'id может содержать только строчные латинские буквы, цифры и дефис (от 1 до 64 символов)',
  name: 'Название не может быть пустым',
  description: 'Описание не может быть пустым',
  durationMinutes: 'Длительность должна быть целым числом от 1 до 480 минут',
  typeId: 'Укажите тип события',
  start: 'Укажите время старта в формате ISO-8601 UTC',
};

function toValidationDetails(
  issues: readonly { path: readonly PropertyKey[]; message: string }[],
): ValidationDetail[] {
  const details = new Map<string, string>();

  for (const issue of issues) {
    const path = String(issue.path[0] ?? '');

    if (!details.has(path)) {
      details.set(path, fieldValidationMessages[path] ?? issue.message);
    }
  }

  return [...details].map(([path, message]) => ({ path, message }));
}

function validationFailed(message: string, details: ValidationDetail[]): ValidationError {
  return { code: 'validation_failed', message, details };
}

function meetingTypeNotFound(): NotFoundError {
  return { code: 'meeting_type_not_found', message: 'Meeting type not found' };
}

export function buildApp(options: BuildAppOptions = {}): FastifyInstance {
  const app = Fastify({ logger: options.logger ?? false });
  const meetingTypes = [...(options.meetingTypes ?? [])];
  const bookings = [...(options.bookings ?? [])];
  const now = options.now ?? (() => new Date());
  const webRoot = options.webRoot;

  if (webRoot && existsSync(webRoot)) {
    app.register(fastifyStatic, { root: webRoot, wildcard: false });
    app.setNotFoundHandler((request, reply) => {
      const path = request.url.split('?')[0] ?? '/';
      const isSpaRoute =
        (request.method === 'GET' || request.method === 'HEAD') &&
        !isApiPath(path) &&
        extname(path) === '';

      if (isSpaRoute) {
        return reply.type('text/html').sendFile('index.html');
      }

      return reply.status(404).send({
        statusCode: 404,
        error: 'Not Found',
        message: `Route ${request.method}:${request.url} not found`,
      });
    });
  }

  app.get('/health', async (): Promise<HealthResponse> => ({ status: 'ok' }));
  app.get('/meeting-types', async (): Promise<MeetingType[]> => meetingTypes);
  app.post('/meeting-types', async (request, reply) => {
    const parsed = zMeetingTypesCreateBody.safeParse(request.body);

    if (!parsed.success) {
      return reply
        .status(422)
        .send(validationFailed('Проверьте поля типа события', toValidationDetails(parsed.error.issues)));
    }

    const meetingType = parsed.data;

    if (meetingTypes.some(({ id }) => id === meetingType.id)) {
      const conflict: ConflictError = {
        code: 'meeting_type_id_taken',
        message: `Тип события с id «${meetingType.id}» уже существует`,
      };

      return reply.status(409).send(conflict);
    }

    meetingTypes.push(meetingType);

    return reply.status(201).send(meetingType);
  });

  app.get<{ Params: MeetingTypeParams }>('/meeting-types/:id', async (request, reply) => {
    const meetingType = meetingTypes.find((candidate) => candidate.id === request.params.id);

    if (!meetingType) {
      return reply.status(404).send(meetingTypeNotFound());
    }

    return meetingType;
  });

  app.get<{ Params: MeetingTypeParams }>(
    '/meeting-types/:id/slots',
    async (request, reply): Promise<SlotsResponse | undefined> => {
      const meetingType = meetingTypes.find((candidate) => candidate.id === request.params.id);

      if (!meetingType) {
        return reply.status(404).send(meetingTypeNotFound());
      }

      return slotsForMeetingType(meetingType, { bookings, now: now() });
    },
  );

  app.post('/bookings', async (request, reply) => {
    const parsed = zBookingsCreateBody.safeParse(request.body);

    if (!parsed.success) {
      return reply
        .status(422)
        .send(validationFailed('Проверьте данные брони', toValidationDetails(parsed.error.issues)));
    }

    const { typeId, start } = parsed.data;
    const meetingType = meetingTypes.find((candidate) => candidate.id === typeId);

    if (!meetingType) {
      return reply.status(404).send(meetingTypeNotFound());
    }

    const startDate = new Date(start);
    const validationMessage = bookingStartValidationError(
      startDate,
      meetingType.durationMinutes,
      now(),
    );

    if (validationMessage) {
      return reply
        .status(422)
        .send(validationFailed('Проверьте данные брони', [{ path: 'start', message: validationMessage }]));
    }

    const startMs = startDate.getTime();
    const endMs = startMs + meetingType.durationMinutes * 60_000;

    const overlaps = bookings.some((booking) =>
      intervalsOverlap(startMs, endMs, Date.parse(booking.start), Date.parse(booking.end)),
    );

    if (overlaps) {
      const conflict: ConflictError = {
        code: 'slot_taken',
        message: 'Это время уже занято, выберите другой слот',
      };

      return reply.status(409).send(conflict);
    }

    const booking: Booking = {
      id: randomUUID(),
      typeId,
      start: new Date(startMs).toISOString(),
      end: new Date(endMs).toISOString(),
    };

    bookings.push(booking);

    return reply.status(201).send(booking);
  });

  app.get('/bookings/upcoming', async (): Promise<Booking[]> => {
    const nowMs = now().getTime();

    return [...bookings]
      .filter((booking) => Date.parse(booking.start) >= nowMs)
      .sort((first, second) => Date.parse(first.start) - Date.parse(second.start));
  });

  return app;
}

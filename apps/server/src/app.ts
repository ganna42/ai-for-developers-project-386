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
import { randomUUID } from 'node:crypto';
import Fastify, { type FastifyInstance } from 'fastify';
import { bookingStartValidationError, slotsForMeetingType } from './slots';

export type BuildAppOptions = {
  logger?: boolean;
  meetingTypes?: MeetingType[];
  bookings?: Booking[];
  now?: () => Date;
};

type MeetingTypeParams = {
  id: string;
};

const fieldValidationMessages: Record<string, string> = {
  id: 'id должен содержать от 1 до 64 символов: строчные латинские буквы, цифры и дефис',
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

export function buildApp(options: BuildAppOptions = {}): FastifyInstance {
  const app = Fastify({ logger: options.logger ?? false });
  const meetingTypes = [...(options.meetingTypes ?? [])];
  const bookings = [...(options.bookings ?? [])];
  const now = options.now ?? (() => new Date());

  app.get('/health', async (): Promise<HealthResponse> => ({ status: 'ok' }));
  app.get('/meeting-types', async (): Promise<MeetingType[]> => meetingTypes);
  app.post('/meeting-types', async (request, reply) => {
    const parsed = zMeetingTypesCreateBody.safeParse(request.body);

    if (!parsed.success) {
      const validation: ValidationError = {
        code: 'validation_failed',
        message: 'Проверьте поля типа события',
        details: toValidationDetails(parsed.error.issues),
      };

      return reply.status(422).send(validation);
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
      const notFound: NotFoundError = {
        code: 'meeting_type_not_found',
        message: 'Meeting type not found',
      };

      return reply.status(404).send(notFound);
    }

    return meetingType;
  });

  app.get<{ Params: MeetingTypeParams }>(
    '/meeting-types/:id/slots',
    async (request, reply): Promise<SlotsResponse | undefined> => {
      const meetingType = meetingTypes.find((candidate) => candidate.id === request.params.id);

      if (!meetingType) {
        const notFound: NotFoundError = {
          code: 'meeting_type_not_found',
          message: 'Meeting type not found',
        };

        return reply.status(404).send(notFound);
      }

      return slotsForMeetingType(meetingType, { bookings, now: now() });
    },
  );

  app.post('/bookings', async (request, reply) => {
    const parsed = zBookingsCreateBody.safeParse(request.body);

    if (!parsed.success) {
      const validation: ValidationError = {
        code: 'validation_failed',
        message: 'Проверьте данные брони',
        details: toValidationDetails(parsed.error.issues),
      };

      return reply.status(422).send(validation);
    }

    const { typeId, start } = parsed.data;
    const meetingType = meetingTypes.find((candidate) => candidate.id === typeId);

    if (!meetingType) {
      const notFound: NotFoundError = {
        code: 'meeting_type_not_found',
        message: 'Meeting type not found',
      };

      return reply.status(404).send(notFound);
    }

    const startDate = new Date(start);
    const validationMessage = bookingStartValidationError(
      startDate,
      meetingType.durationMinutes,
      now(),
    );

    if (validationMessage) {
      const validation: ValidationError = {
        code: 'validation_failed',
        message: 'Проверьте данные брони',
        details: [{ path: 'start', message: validationMessage }],
      };

      return reply.status(422).send(validation);
    }

    const startMs = startDate.getTime();
    const endMs = startMs + meetingType.durationMinutes * 60_000;

    const overlaps = bookings.some(
      (booking) => startMs < Date.parse(booking.end) && Date.parse(booking.start) < endMs,
    );

    if (overlaps) {
      const conflict: ConflictError = {
        code: 'slot_taken',
        message: 'Это время уже занято',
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

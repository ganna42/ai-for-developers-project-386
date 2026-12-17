import { MantineProvider } from '@mantine/core';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';

type CreateResponse = {
  status: number;
  body: unknown;
};

const existingMeetingType = {
  id: 'intro-call',
  name: 'Знакомство',
  description: 'Короткий разговор о задачах',
  durationMinutes: 30,
};

const createdMeetingType = {
  id: 'deep-dive',
  name: 'Разбор',
  description: 'Подробная консультация',
  durationMinutes: 60,
};

function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function mockApi({
  meetingTypes = [],
  create,
}: {
  meetingTypes?: unknown[];
  create?: CreateResponse;
} = {}) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: Request) => {
      const url = new URL(input.url);

      if (input.method === 'POST' && url.pathname === '/meeting-types') {
        return jsonResponse(create?.body, create?.status ?? 201);
      }

      return jsonResponse(meetingTypes, 200);
    }),
  );
}

function renderAdminPage() {
  window.history.pushState({}, '', '/admin/meeting-types');

  return render(<App />, {
    wrapper: ({ children }) => <MantineProvider env="test">{children}</MantineProvider>,
  });
}

function fillMeetingTypeForm({
  id = 'deep-dive',
  name = 'Разбор',
  description = 'Подробная консультация',
  durationMinutes = '60',
} = {}) {
  fireEvent.change(screen.getByLabelText(/^id/), { target: { value: id } });
  fireEvent.change(screen.getByLabelText(/^Название/), { target: { value: name } });
  fireEvent.change(screen.getByLabelText(/^Описание/), { target: { value: description } });
  fireEvent.change(screen.getByLabelText(/^Длительность, минут/), {
    target: { value: durationMinutes },
  });
}

function submitMeetingTypeForm() {
  fireEvent.click(screen.getByRole('button', { name: 'Создать тип' }));
}

describe('admin meeting types page', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('creates a meeting type and shows it in the list', async () => {
    mockApi({ create: { status: 201, body: createdMeetingType } });
    renderAdminPage();

    fillMeetingTypeForm();
    submitMeetingTypeForm();

    expect(await screen.findByRole('heading', { name: 'Разбор' })).toBeInTheDocument();
    expect(screen.getByText('Подробная консультация')).toBeInTheDocument();
    expect(screen.getByText('60 мин')).toBeInTheDocument();
  });

  it('shows an error next to the form when the id is already taken', async () => {
    mockApi({
      meetingTypes: [existingMeetingType],
      create: {
        status: 409,
        body: {
          code: 'meeting_type_id_taken',
          message: 'Тип события с id «intro-call» уже существует',
        },
      },
    });
    renderAdminPage();

    fillMeetingTypeForm({ id: 'intro-call', durationMinutes: '15' });
    submitMeetingTypeForm();

    expect(
      await screen.findByText('Тип события с id «intro-call» уже существует'),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Знакомство' })).toBeInTheDocument();
  });

  it('shows validation details next to the form when the data is invalid', async () => {
    mockApi({
      create: {
        status: 422,
        body: {
          code: 'validation_failed',
          message: 'Проверьте поля типа события',
          details: [
            {
              path: 'id',
              message:
                'id может содержать только строчные латинские буквы, цифры и дефис (от 1 до 64 символов)',
            },
          ],
        },
      },
    });
    renderAdminPage();

    fillMeetingTypeForm({ id: 'Intro Call' });
    submitMeetingTypeForm();

    expect(await screen.findByText('Проверьте поля типа события')).toBeInTheDocument();
    expect(
      screen.getByText(
        'id может содержать только строчные латинские буквы, цифры и дефис (от 1 до 64 символов)',
      ),
    ).toBeInTheDocument();
  });
});

import type { MeetingType } from '@booking/api-client';
import { MantineProvider } from '@mantine/core';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';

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

function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function mockApi(types: MeetingType[]) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = input instanceof Request ? input.url : String(input);
      const path = new URL(url, 'http://localhost').pathname;

      if (path === '/meeting-types') {
        return jsonResponse(types, 200);
      }

      const typeId = path.replace('/meeting-types/', '');
      const meetingType = types.find((candidate) => candidate.id === typeId);

      if (!meetingType) {
        return jsonResponse({ code: 'meeting_type_not_found', message: 'Meeting type not found' }, 404);
      }

      return jsonResponse(meetingType, 200);
    }),
  );
}

function renderApp(path: string) {
  window.history.pushState({}, '', path);

  return render(<App />, {
    wrapper: ({ children }) => <MantineProvider env="test">{children}</MantineProvider>,
  });
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('meeting type page', () => {
  it('shows the name, description and duration of the meeting type from a direct URL', async () => {
    mockApi(meetingTypes);

    renderApp('/booking/deep-dive');

    expect(await screen.findByRole('heading', { name: 'Разбор' })).toBeInTheDocument();
    expect(screen.getByText('Подробная консультация')).toBeInTheDocument();
    expect(screen.getByText('60 мин')).toBeInTheDocument();
  });

  it('shows the not found message and a link back to the list for an unknown type', async () => {
    mockApi(meetingTypes);

    renderApp('/booking/unknown-type');

    expect(await screen.findByRole('heading', { name: 'Тип встречи не найден' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Вернуться к списку видов брони' })).toHaveAttribute(
      'href',
      '/booking',
    );
  });

  it('opens the type page from the meeting types list', async () => {
    mockApi(meetingTypes);

    renderApp('/booking');

    const link = await screen.findByRole('link', { name: /Знакомство/ });
    expect(link).toHaveAttribute('href', '/booking/intro-call');

    fireEvent.click(link);

    expect(window.location.pathname).toBe('/booking/intro-call');
    expect(await screen.findByText('Короткий разговор о задачах')).toBeInTheDocument();
    expect(screen.getByText('30 мин')).toBeInTheDocument();
  });
});

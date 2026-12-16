import type { Booking, MeetingType } from '@booking/api-client';
import { MantineProvider } from '@mantine/core';
import { cleanup, render, screen } from '@testing-library/react';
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

function mockApi(bookings: Booking[]) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = input instanceof Request ? input.url : String(input);
      const path = new URL(url, 'http://localhost').pathname;

      if (path === '/bookings/upcoming') {
        return jsonResponse(bookings, 200);
      }

      if (path === '/meeting-types') {
        return jsonResponse(meetingTypes, 200);
      }

      return jsonResponse({ code: 'meeting_type_not_found', message: 'Meeting type not found' }, 404);
    }),
  );
}

function renderPage() {
  window.history.pushState({}, '', '/admin/bookings');

  return render(<App />, {
    wrapper: ({ children }) => <MantineProvider env="test">{children}</MantineProvider>,
  });
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('admin bookings page', () => {
  it('shows upcoming meetings with type name, date, time range and duration', async () => {
    mockApi([
      {
        id: 'booking-1',
        typeId: 'intro-call',
        start: '2026-03-04T08:00:00.000Z',
        end: '2026-03-04T08:30:00.000Z',
      },
      {
        id: 'booking-2',
        typeId: 'deep-dive',
        start: '2026-03-05T07:00:00.000Z',
        end: '2026-03-05T08:00:00.000Z',
      },
    ]);

    renderPage();

    expect(await screen.findByRole('heading', { name: 'Предстоящие встречи' })).toBeInTheDocument();
    expect(screen.getByText('Знакомство')).toBeInTheDocument();
    expect(screen.getByText('Разбор')).toBeInTheDocument();
    expect(screen.getByText(/4 марта 2026/)).toBeInTheDocument();
    expect(screen.getByText(/5 марта 2026/)).toBeInTheDocument();
    expect(screen.getByText(/11:00–11:30 \(Europe\/Moscow\)/)).toBeInTheDocument();
    expect(screen.getByText(/10:00–11:00 \(Europe\/Moscow\)/)).toBeInTheDocument();
    expect(screen.getByText('30 мин')).toBeInTheDocument();
    expect(screen.getByText('60 мин')).toBeInTheDocument();
  });

  it('shows the empty state when there are no upcoming meetings', async () => {
    mockApi([]);

    renderPage();

    expect(await screen.findByText('Предстоящих встреч нет')).toBeInTheDocument();
  });
});

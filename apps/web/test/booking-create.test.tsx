import type { MeetingType } from '@booking/api-client';
import { MantineProvider } from '@mantine/core';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';

const meetingType: MeetingType = {
  id: 'deep-dive',
  name: 'Разбор',
  description: 'Подробная консультация',
  durationMinutes: 30,
};

const dates = Array.from({ length: 14 }, (_, offset) => {
  const date = new Date(Date.UTC(2026, 2, 4 + offset));
  return date.toISOString().slice(0, 10);
});

function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

type MockOptions = {
  conflict?: boolean;
};

function mockApi(options: MockOptions = {}) {
  const startsByDate: Record<string, string[]> = {
    '2026-03-04': ['2026-03-04T07:00:00.000Z', '2026-03-04T07:15:00.000Z'],
    '2026-03-05': ['2026-03-05T08:00:00.000Z'],
  };

  const currentSlots = () => ({
    days: dates.map((date) => ({ date, starts: startsByDate[date] ?? [] })),
  });

  function removeStart(start: string) {
    for (const date of Object.keys(startsByDate)) {
      startsByDate[date] = startsByDate[date].filter((candidate) => candidate !== start);
    }
  }

  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = input instanceof Request ? input : undefined;
    const url = request ? new URL(request.url) : new URL(String(input), 'http://localhost');
    const path = url.pathname;
    const method = (request?.method ?? init?.method ?? 'GET').toUpperCase();

    if (method === 'POST' && path === '/bookings') {
      const rawBody = request ? await request.clone().text() : String(init?.body ?? '{}');
      const body = JSON.parse(rawBody) as { typeId: string; start: string };

      removeStart(body.start);

      if (options.conflict) {
        return jsonResponse(
          { code: 'slot_taken', message: 'Это время уже занято, выберите другой слот' },
          409,
        );
      }

      return jsonResponse(
        {
          id: 'booking-1',
          typeId: body.typeId,
          start: body.start,
          end: new Date(Date.parse(body.start) + meetingType.durationMinutes * 60_000).toISOString(),
        },
        201,
      );
    }

    if (path === '/meeting-types/deep-dive/slots') {
      return jsonResponse(currentSlots(), 200);
    }

    if (path === '/meeting-types/deep-dive') {
      return jsonResponse(meetingType, 200);
    }

    return jsonResponse({ code: 'meeting_type_not_found', message: 'Meeting type not found' }, 404);
  });

  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function renderPage() {
  window.history.pushState({}, '', '/booking/deep-dive');

  return render(<App />, {
    wrapper: ({ children }) => <MantineProvider env="test">{children}</MantineProvider>,
  });
}

async function chooseSlot() {
  expect(await screen.findByRole('heading', { name: 'Разбор' })).toBeInTheDocument();
  const slot = await screen.findByRole('button', { name: /10:00–10:30/ });
  fireEvent.click(slot);
  fireEvent.click(screen.getByRole('button', { name: 'Забронировать' }));
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('booking', () => {
  it('books a selected slot and shows the summary with further actions', async () => {
    mockApi();

    renderPage();
    await chooseSlot();

    expect(await screen.findByRole('heading', { name: 'Вы записаны' })).toBeInTheDocument();
    expect(screen.getByText('Разбор')).toBeInTheDocument();
    expect(screen.getByText(/4 марта 2026/)).toBeInTheDocument();
    expect(screen.getByText(/10:00–10:30 \(Europe\/Moscow\)/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'На главную' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('button', { name: 'Записаться ещё' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Записаться ещё' }));

    expect(await screen.findByRole('heading', { name: 'Разбор' })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: /10:15–10:45/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /10:00–10:30/ })).not.toBeInTheDocument();
  });

  it('shows a conflict message, resets the selection and refreshes slots keeping the day', async () => {
    mockApi({ conflict: true });

    renderPage();
    await chooseSlot();

    expect(
      await screen.findByText('Это время уже занято, выберите другой слот'),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Разбор' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '4 марта' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(await screen.findByRole('button', { name: /10:15–10:45/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /10:00–10:30/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Забронировать' })).toBeDisabled();
  });
});

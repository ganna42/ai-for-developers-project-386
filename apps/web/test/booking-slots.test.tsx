import type { MeetingType, SlotsResponse } from '@booking/api-client';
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

const startsByDate: Record<string, string[]> = {
  '2026-03-04': ['2026-03-04T07:00:00.000Z', '2026-03-04T07:15:00.000Z'],
  '2026-03-05': ['2026-03-05T08:00:00.000Z'],
  '2026-03-09': ['2026-03-09T06:00:00.000Z'],
};

const slots: SlotsResponse = {
  days: dates.map((date) => ({ date, starts: startsByDate[date] ?? [] })),
};

function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function mockApi() {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = input instanceof Request ? input.url : String(input);
      const path = new URL(url, 'http://localhost').pathname;

      if (path === '/meeting-types/deep-dive/slots') {
        return jsonResponse(slots, 200);
      }

      if (path === '/meeting-types/deep-dive') {
        return jsonResponse(meetingType, 200);
      }

      return jsonResponse({ code: 'meeting_type_not_found', message: 'Meeting type not found' }, 404);
    }),
  );
}

function renderPage() {
  window.history.pushState({}, '', '/booking/deep-dive');

  return render(<App />, {
    wrapper: ({ children }) => <MantineProvider env="test">{children}</MantineProvider>,
  });
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('meeting type slots', () => {
  it('shows a 14-day calendar and disables days without starts', async () => {
    mockApi();

    renderPage();

    expect(await screen.findByRole('heading', { name: 'Разбор' })).toBeInTheDocument();

    const dayButtons = screen.getAllByRole('button', { name: /марта/ });
    expect(dayButtons).toHaveLength(14);

    expect(screen.getByRole('button', { name: '4 марта' })).toBeEnabled();
    expect(screen.getByRole('button', { name: '5 марта' })).toBeEnabled();
    expect(screen.getByRole('button', { name: '6 марта' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '7 марта' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '8 марта' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '14 марта' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '15 марта' })).toBeDisabled();
  });

  it('shows the starts of the selected day and lets the guest pick a start', async () => {
    mockApi();

    renderPage();

    expect(await screen.findByRole('heading', { name: 'Разбор' })).toBeInTheDocument();

    // The first day with free starts is selected by default.
    expect(screen.getByRole('button', { name: '4 марта' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(await screen.findByRole('button', { name: '10:00–10:30' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '10:15–10:45' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '11:00–11:30' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '5 марта' }));

    expect(screen.getByRole('button', { name: '5 марта' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(await screen.findByRole('button', { name: '11:00–11:30' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '10:00–10:30' })).not.toBeInTheDocument();

    const start = screen.getByRole('button', { name: '11:00–11:30' });
    expect(start).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(start);

    expect(screen.getByRole('button', { name: '11:00–11:30' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});

import { MantineProvider } from '@mantine/core';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';

function mockMeetingTypes(body: unknown) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      return new Response(JSON.stringify(body), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }),
  );
}

function renderApp() {
  return render(<App />, {
    wrapper: ({ children }) => <MantineProvider env="test">{children}</MantineProvider>,
  });
}

describe('App', () => {
  beforeEach(() => {
    window.history.pushState({}, '', '/');
    mockMeetingTypes([]);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('renders the home page with title, description and booking link', () => {
    renderApp();

    expect(screen.getByRole('heading', { name: 'Календарь звонков' })).toBeInTheDocument();
    expect(
      screen.getByText('Выберите удобное время для звонка — без регистрации.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Записаться' })).toHaveAttribute('href', '/booking');
  });

  it('navigates to the booking page', async () => {
    renderApp();

    fireEvent.click(screen.getByRole('link', { name: 'Записаться' }));

    expect(await screen.findByRole('heading', { name: 'Запись на звонок' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/booking');
  });

  it('shows the meeting types with name, description and duration', async () => {
    mockMeetingTypes([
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
    ]);
    window.history.pushState({}, '', '/booking');
    renderApp();

    expect(await screen.findByRole('heading', { name: 'Знакомство' })).toBeInTheDocument();
    expect(screen.getByText('Короткий разговор о задачах')).toBeInTheDocument();
    expect(screen.getByText('30 мин')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Разбор' })).toBeInTheDocument();
    expect(screen.getByText('Подробная консультация')).toBeInTheDocument();
    expect(screen.getByText('60 мин')).toBeInTheDocument();
  });

  it('shows the empty state when there are no meeting types', async () => {
    window.history.pushState({}, '', '/booking');
    renderApp();

    expect(await screen.findByText('Пока нет видов брони')).toBeInTheDocument();
  });

  it('opens the booking page from a direct URL and links back home', async () => {
    window.history.pushState({}, '', '/booking');
    renderApp();

    expect(await screen.findByRole('heading', { name: 'Запись на звонок' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('link', { name: 'На главную' }));

    expect(screen.getByRole('heading', { name: 'Календарь звонков' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/');
  });
});

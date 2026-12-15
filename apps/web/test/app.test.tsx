import { MantineProvider } from '@mantine/core';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from '../src/App';

function renderApp() {
  return render(<App />, {
    wrapper: ({ children }) => <MantineProvider env="test">{children}</MantineProvider>,
  });
}

describe('App', () => {
  beforeEach(() => {
    window.history.pushState({}, '', '/');
  });

  afterEach(() => {
    cleanup();
  });

  it('renders the home page with title, description and booking link', () => {
    renderApp();

    expect(screen.getByRole('heading', { name: 'Календарь звонков' })).toBeInTheDocument();
    expect(
      screen.getByText('Выберите удобное время для звонка — без регистрации.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Записаться' })).toHaveAttribute('href', '/booking');
  });

  it('navigates to the booking placeholder page', async () => {
    renderApp();

    fireEvent.click(screen.getByRole('link', { name: 'Записаться' }));

    expect(await screen.findByRole('heading', { name: 'Запись на звонок' })).toBeInTheDocument();
    expect(screen.getByText('Скоро здесь можно будет выбрать время.')).toBeInTheDocument();
    expect(window.location.pathname).toBe('/booking');
  });

  it('opens the booking placeholder from a direct URL and links back home', () => {
    window.history.pushState({}, '', '/booking');
    renderApp();

    expect(screen.getByRole('heading', { name: 'Запись на звонок' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('link', { name: 'На главную' }));

    expect(screen.getByRole('heading', { name: 'Календарь звонков' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/');
  });
});

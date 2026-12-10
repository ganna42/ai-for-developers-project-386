import { MantineProvider } from '@mantine/core';
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('App', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders the title and reports the API health status', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => jsonResponse({ status: 'ok' })),
    );

    render(<App />, {
      wrapper: ({ children }) => (
        <MantineProvider env="test">{children}</MantineProvider>
      ),
    });

    expect(screen.getByText('Календарь звонков')).toBeInTheDocument();
    expect(await screen.findByText('Сервис доступен')).toBeInTheDocument();
  });
});

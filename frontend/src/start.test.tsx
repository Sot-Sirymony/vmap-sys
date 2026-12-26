import { act, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { startApp } from './start';

/** V100: the whole app as the browser starts it, on the pages that need no answer from the server. */
describe('startApp', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('shows the sign-in page to a new visitor', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));
    const root = document.createElement('div');
    document.body.append(root);
    await act(async () => startApp(root));
    expect(await screen.findByRole('heading', { name: 'Vision Mapping Management System' }, { timeout: 10_000 })).toBeInTheDocument();
    expect(root.querySelector('input[type="password"]')).not.toBeNull();
  }, 30_000);
});

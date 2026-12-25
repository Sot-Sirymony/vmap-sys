import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/apiClient';
import { isMissing, MissingRecord } from '../components/common/MissingRecord';
import { PageNavigation } from '../components/layout/PageNavigation';
import { setCurrentLanguage } from '../i18n/translate';
import { currentLocation, renderPage } from '../test/render';
import { NotFoundPage } from './NotFoundPage';

const openPalette = vi.fn();
vi.mock('../components/layout/command-palette-context', () => ({ useCommandPalette: () => ({ openPalette }) }));

describe('NotFoundPage (V102, FR-102-22, AC-102-12)', () => {
  it('says the page does not exist, names the address, and offers Today and Search', async () => {
    renderPage(<><PageNavigation /><NotFoundPage /></>, { route: '/dreems/caf%C3%A9' });
    expect(screen.getByRole('heading', { level: 1, name: 'This page does not exist' })).toBeInTheDocument();
    expect(document.title).toBe('Page not found | Vision Map');
    expect(screen.getByText('/dreems/café')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));
    expect(openPalette).toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Go to Today' }));
    expect(currentLocation()).toBe('/today');
  });

  it('shows a broken address as it is', () => {
    renderPage(<NotFoundPage />, { route: '/bad%E0%A4%A' });
    expect(screen.getByText('/bad%E0%A4%A', { selector: 'code' })).toBeInTheDocument();
  });
});

describe('MissingRecord (V102, FR-102-23)', () => {
  afterEach(() => setCurrentLanguage('en'));

  it('keeps the text of before and leads to the list', async () => {
    renderPage(<MissingRecord kind="goal" />);
    expect(screen.getByRole('alert')).toHaveTextContent('This record was not found. It may belong to someone else or have been deleted.');
    await userEvent.click(screen.getByRole('button', { name: 'Go to Goals' }));
    expect(currentLocation()).toBe('/goals');
  });

  it('is for the answer 404 only, so a lost connection keeps its own message', () => {
    expect(isMissing(new ApiError('Dream not found: 5', 404))).toBe(true);
    expect(isMissing(new ApiError('Server error', 500))).toBe(false);
    expect(isMissing(new Error('Network'))).toBe(false);
  });
});

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/apiClient';
import { getSharedPlan } from '../api/planShareApi';
import { storedLanguage } from '../i18n/translate';
import { SharedPlanPage } from './SharedPlanPage';

vi.mock('../api/planShareApi', () => ({ getSharedPlan: vi.fn() }));

const page = () => render(
  <MemoryRouter initialEntries={['/shared/abc123']}>
    <Routes><Route path="/shared/:token" element={<SharedPlanPage />} /></Routes>
  </MemoryRouter>,
);

describe('SharedPlanPage (v0.1 FR-10)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows the shared dream, the ask and its steps without signing in', async () => {
    vi.mocked(getSharedPlan).mockResolvedValue({
      ownerFirstName: 'Sokha',
      partnerName: 'Dara',
      message: 'Could you check my first steps?',
      dreamTitle: 'Open a bakery',
      progressPercent: 40,
      goals: [{ title: 'Plan the shop', status: 'IN_PROGRESS', progressPercent: 40,
        steps: [{ title: 'Write the menu', status: 'COMPLETED', targetDate: '2026-12-01' }] }],
    });
    page();

    expect(await screen.findByRole('heading', { name: 'Open a bakery' })).toBeInTheDocument();
    expect(getSharedPlan).toHaveBeenCalledWith('abc123');
    expect(screen.getByText('Sokha shared this plan with you')).toBeInTheDocument();
    expect(screen.getByText('Could you check my first steps?')).toBeInTheDocument();
    expect(screen.getByText(/Write the menu/)).toBeInTheDocument();
  });

  it('can show the shared goals and steps as a view-only timeline (TL-FR-48)', async () => {
    vi.mocked(getSharedPlan).mockResolvedValue({
      ownerFirstName: 'Sokha', dreamTitle: 'Open a bakery', progressPercent: 40, targetDate: '2027-06-30',
      goals: [{ title: 'Plan the shop', status: 'IN_PROGRESS', progressPercent: 40, targetDate: '2027-03-31',
        steps: [{ title: 'Write the menu', status: 'COMPLETED', targetDate: '2026-12-01' }] }],
    });
    page();
    await screen.findByRole('heading', { name: 'Open a bakery' });

    await userEvent.click(screen.getByRole('button', { name: 'Timeline' }));
    const timeline = within(screen.getByRole('region', { name: 'Timeline of Open a bakery' }));
    expect(timeline.getByRole('img', { name: /^Goal\s+Plan the shop/ })).toBeInTheDocument();
    expect(timeline.getByRole('img', { name: /^Step\s+Write the menu/ })).toBeInTheDocument();
    expect(timeline.queryAllByRole('button', { name: /^(Goal|Step)\s/ })).toHaveLength(0);

    await userEvent.click(screen.getByRole('button', { name: 'List' }));
    expect(screen.getByText(/Write the menu/)).toBeInTheDocument();
  });

  it('says plainly when the link no longer works', async () => {
    vi.mocked(getSharedPlan).mockRejectedValue(new ApiError('Share not found', 404));
    page();
    expect(await screen.findByText('This link has ended or was stopped.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
  });

  const plan = {
    ownerFirstName: 'Sokha', message: 'Could you check it?', dreamTitle: 'Open a bakery', progressPercent: 40, targetDate: '2026-12-30',
    asOf: '2026-12-24T03:15:00Z', expiresAt: '2027-03-24T03:15:00Z',
    goals: [{ title: 'Plan the shop', status: 'IN_PROGRESS' as const, progressPercent: 40, targetDate: '2026-11-01',
      steps: [{ title: 'Write the menu', status: 'COMPLETED' as const, targetDate: '2026-10-01' }] }],
  };

  it('says what day it shows, until when the link works, how to answer, and every year (FR-108-25 to 27, AC-108-13)', async () => {
    vi.mocked(getSharedPlan).mockResolvedValue(plan);
    page();
    expect(await screen.findByText(/^Read only · as of Dec 24, 2026, \d\d:15 · this link works until Mar 24, 2027$/)).toBeInTheDocument();
    expect(screen.getByText('Answer Sokha in the way you got this link.')).toBeInTheDocument();
    expect(screen.getByText('Target date: Dec 30, 2026')).toBeInTheDocument();
    expect(screen.getByText('Nov 1, 2026')).toBeInTheDocument();
    expect(screen.getByText(/^Write the menu · Oct 1, 2026/)).toBeInTheDocument();
    expect(screen.getByText(/^Vision Map helps people/)).toBeInTheDocument();
  });

  it.each([
    [new TypeError('Failed to fetch'), /^No connection/],
    [new ApiError('Too many requests', 429), /^This link was opened too often/],
    [new ApiError('Server error', 500), /^Something went wrong on our side/],
  ])('never says that a link has ended when the server did not (FR-108-28, AC-108-14): %s', async (failure, words) => {
    vi.mocked(getSharedPlan).mockRejectedValueOnce(failure).mockResolvedValue(plan);
    page();
    expect(await screen.findByText(words)).toBeInTheDocument();
    expect(screen.queryByText('This link has ended or was stopped.')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('heading', { name: 'Open a bakery' })).toBeInTheDocument();
    expect(screen.queryByText(words)).not.toBeInTheDocument();
  });

  it('keeps the list for paper while the Timeline shows, and prints (FR-108-29)', async () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    vi.mocked(getSharedPlan).mockResolvedValue(plan);
    const { container } = page();
    await userEvent.click(await screen.findByRole('button', { name: 'Timeline' }));
    expect(container.querySelector('.shared-plan__paper-only')).toHaveTextContent('Write the menu');
    await userEvent.click(screen.getByRole('button', { name: 'Print or save as PDF' }));
    expect(print).toHaveBeenCalledOnce();
    print.mockRestore();
  });

  it('opens in the language of the reader (FR-108-24)', () => {
    const languages = vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['fr-FR', 'km-KH', 'en']);
    localStorage.clear();
    try {
      window.history.pushState({}, '', '/shared/abc');
      expect(storedLanguage()).toBe('km');
      window.history.pushState({}, '', '/shared/abc?lang=en');
      expect(storedLanguage()).toBe('en');
      window.history.pushState({}, '', '/shared/abc');
      localStorage.setItem('vms.language', 'en');
      expect(storedLanguage()).toBe('en');
      localStorage.clear();
      languages.mockReturnValue(['fr-FR']);
      expect(storedLanguage()).toBe('en');
      // V114 (D-114-2): the first visit of every page opens in the language of the reader; the address counts only here.
      languages.mockReturnValue(['km-KH']);
      window.history.pushState({}, '', '/shared-by-me?lang=en');
      expect(storedLanguage()).toBe('km');
    } finally {
      window.history.pushState({}, '', '/');
      languages.mockRestore();
    }
  });
});

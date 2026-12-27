import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as goalApi from '../api/goalApi';
import * as growthApi from '../api/growthApi';
import * as visionAreaApi from '../api/visionAreaApi';
import { PrivacyLine, readersOf } from '../components/growth/PrivacyLine';
import { currentLocation, renderPage } from '../test/render';
import type { CriticismEntry, EntryPrivacy, Setback, Verse } from '../types/growth';
import { CriticismLogPage } from './CriticismLogPage';
import { SetbacksPage } from './SetbacksPage';
import { VersesPage } from './VersesPage';

vi.mock('../api/growthApi');
vi.mock('../api/goalApi');
vi.mock('../api/visionAreaApi');

const setback = (id: number, more: Partial<Setback> = {}): Setback => ({
  id, entryDate: '2026-12-10', whatHappened: `Attempt ${id}`, status: 'OPEN', ...more,
});
const nobody: EntryPrivacy = {
  coachName: null, coachReadsJournals: false, dreamCoachReadsJournals: false, assistantReadsPlan: false,
  assistantReadsReflections: false, assistantReadsCriticism: false, planApps: [], reflectionApps: [], criticismApps: [],
};

beforeEach(() => {
  vi.resetAllMocks();
  sessionStorage.clear();
  vi.mocked(goalApi.listGoals).mockResolvedValue([]);
  vi.mocked(visionAreaApi.listVisionAreas).mockResolvedValue([]);
  vi.mocked(growthApi.getEntryPrivacy).mockResolvedValue(nobody);
});

describe('Archive, Undo and Restore (FR-107-01, FR-107-02, FR-107-05)', () => {
  it('archives without a question and brings the entry back with Undo', async () => {
    vi.mocked(growthApi.listSetbacks).mockResolvedValueOnce([setback(3)]).mockResolvedValueOnce([]).mockResolvedValue([setback(3)]);
    renderPage(<SetbacksPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Archive' }));
    expect(await screen.findByText('Archived.')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText('Attempt 3')).not.toBeInTheDocument());
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(growthApi.restoreSetback).toHaveBeenCalledWith('token', 3);
    expect(await screen.findByText('Attempt 3')).toBeInTheDocument();
    expect(screen.getByText('The entry is back.')).toBeInTheDocument();
  });

  it('says so when Undo failed, and tries again', async () => {
    vi.mocked(growthApi.listSetbacks).mockResolvedValue([setback(3)]);
    vi.mocked(growthApi.restoreSetback).mockRejectedValueOnce(new Error('Server down')).mockResolvedValue(undefined);
    renderPage(<SetbacksPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Archive' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    expect(await screen.findByText('This entry could not be restored. Server down')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('The entry is back.')).toBeInTheDocument();
  });

  it('shows archived entries on request, and restores one', async () => {
    vi.mocked(growthApi.listSetbacks).mockImplementation(async (_token, archived) =>
      (archived ? [setback(1), setback(2, { archived: true })] : [setback(1)]));
    renderPage(<SetbacksPage />);
    await screen.findByText('Attempt 1');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Show archived' }));
    expect(await screen.findByText('Archived')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Restore' }));
    expect(growthApi.restoreSetback).toHaveBeenCalledWith('token', 2);
  });

  it('shows a refused archive beside the entry and keeps the list', async () => {
    vi.mocked(growthApi.listSetbacks).mockResolvedValue([setback(1), setback(2)]);
    vi.mocked(growthApi.archiveSetback).mockRejectedValue(new Error('Server down'));
    renderPage(<SetbacksPage />);
    await userEvent.click((await screen.findAllByRole('button', { name: 'Archive' }))[1]);
    const error = await screen.findByText('This entry could not be archived. Server down');
    expect(document.getElementById('log-entry-2')).toContainElement(error);
    expect(screen.getByText('Attempt 1')).toBeInTheDocument();
  });

  it('archives a verse the same way, and shows an error beside it', async () => {
    const verse: Verse = { id: 4, reference: 'Proverbs 3:5', ownWords: 'Trust', ofTheDay: false, verseDate: '2026-12-01' };
    vi.mocked(growthApi.listVerses).mockImplementation(async (_token, _q, _area, archived) => (archived ? [{ ...verse, archived: true }] : [verse]));
    vi.mocked(growthApi.archiveVerse).mockRejectedValueOnce(new Error('Server down')).mockResolvedValue(undefined);
    renderPage(<VersesPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Archive' }));
    expect(await screen.findByText('This entry could not be archived. Server down')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Archive' }));
    expect(await screen.findByText('Archived.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Show archived' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Restore' }));
    expect(growthApi.restoreVerse).toHaveBeenCalledWith('token', 4);
  });
});

describe('The form (FR-107-03, FR-107-04)', () => {
  it('puts the focus on the heading, and back at the entry afterwards', async () => {
    vi.mocked(growthApi.listSetbacks).mockResolvedValue([setback(1), setback(2)]);
    renderPage(<SetbacksPage />);
    await userEvent.click((await screen.findAllByRole('button', { name: 'Edit' }))[1]);
    expect(screen.getByRole('heading', { name: 'Edit this entry' })).toHaveFocus();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(document.getElementById('log-entry-2')).toHaveFocus();
  });

  it('keeps unsaved text and offers it again, until it is saved', async () => {
    vi.mocked(growthApi.listSetbacks).mockResolvedValue([]);
    vi.mocked(growthApi.createSetback).mockResolvedValue(setback(9));
    const first = renderPage(<SetbacksPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Log an attempt' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'What I tried, or what happened' }), 'Asked too late');
    first.unmount();
    renderPage(<SetbacksPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Log an attempt' }));
    await userEvent.click(screen.getByRole('button', { name: 'Restore what you typed' }));
    expect(screen.getByRole('textbox', { name: 'What I tried, or what happened' })).toHaveValue('Asked too late');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Log an attempt' }));
    expect(screen.queryByRole('button', { name: 'Restore what you typed' })).not.toBeInTheDocument();
  });
});

describe('Search, filters and Show more (FR-107-06)', () => {
  it('has no toolbar for a short log', async () => {
    vi.mocked(growthApi.listSetbacks).mockResolvedValue([setback(1)]);
    renderPage(<SetbacksPage />);
    await screen.findByText('Attempt 1');
    expect(screen.queryByRole('button', { name: /Filters/ })).not.toBeInTheDocument();
  });

  it('shows the latest 30 first, then more', async () => {
    vi.mocked(growthApi.listSetbacks).mockResolvedValue(Array.from({ length: 35 }, (_, index) => setback(index + 1)));
    renderPage(<SetbacksPage />);
    expect(await screen.findByText('Attempt 30')).toBeInTheDocument();
    expect(screen.queryByText('Attempt 31')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Show more (5 left)' }));
    expect(screen.getByText('Attempt 35')).toBeInTheDocument();
  });

  it('shows an old entry that a link asks for', async () => {
    vi.mocked(growthApi.listSetbacks).mockResolvedValue(Array.from({ length: 40 }, (_, index) => setback(index + 1)));
    renderPage(<SetbacksPage />, { route: '/setbacks?entry=36' });
    expect(await screen.findByText('Attempt 36')).toBeInTheDocument();
  });

  it('opens filtered by a goal and keeps typed words out of the address', async () => {
    vi.mocked(growthApi.listSetbacks).mockResolvedValue([
      setback(1, { goalId: 4, goalTitle: 'Find a building' }), setback(2, { goalId: 5, goalTitle: 'Hire a nurse' }), setback(3, { goalId: 4, goalTitle: 'Find a building' }),
    ]);
    renderPage(<SetbacksPage />, { route: '/setbacks?goalId=4' });
    expect(await screen.findByText('Attempt 3')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText('Attempt 2')).not.toBeInTheDocument());
    await userEvent.type(screen.getByRole('searchbox'), 'attempt 1');
    await waitFor(() => expect(screen.queryByText('Attempt 3')).not.toBeInTheDocument());
    expect(currentLocation()).toBe('/setbacks?goalId=4');
  });

  it('filters criticism by the change made', async () => {
    const entry = (id: number, more: Partial<CriticismEntry>): CriticismEntry => ({ id, entryDate: '2026-12-01', source: 'Boss', whatSaid: `Said ${id}`, ...more });
    vi.mocked(growthApi.listCriticism).mockResolvedValue([entry(1, { changePlanned: 'Ask', changeMadeOn: '2026-12-05' }), entry(2, { changePlanned: 'Wait' }), entry(3, {})]);
    renderPage(<CriticismLogPage />, { route: '/criticism-log?change=open' });
    expect(await screen.findByText('Boss: Said 2')).toBeInTheDocument();
    expect(screen.queryByText('Boss: Said 1')).not.toBeInTheDocument();
    expect(screen.queryByText('Boss: Said 3')).not.toBeInTheDocument();
  });
});

describe('Who can read it (FR-107-08, BR-107-2)', () => {
  const plain = (text: string, values?: Record<string, string | number>) =>
    Object.entries(values ?? {}).reduce((all, [key, value]) => all.replace(`{${key}}`, String(value)), text);
  const all: EntryPrivacy = {
    coachName: 'Dara', coachReadsJournals: true, dreamCoachReadsJournals: true, assistantReadsPlan: true, assistantReadsReflections: true,
    assistantReadsCriticism: false, planApps: ['Claude', 'Other app'], reflectionApps: ['Claude'], criticismApps: [],
  };

  it('names the readers of each kind of entry', () => {
    expect(readersOf('journal', all, plain)).toEqual(['your coach Dara', 'the AI Dream Coach', 'the AI assistant in this app', 'Claude']);
    expect(readersOf('log', all, plain)).toEqual(['the AI assistant in this app', 'Claude']);
    expect(readersOf('criticism', all, plain)).toEqual([]);
    expect(readersOf('plan', all, plain)).toEqual(['the AI assistant in this app', 'Claude', 'Other app']);
  });

  it('says it in one line that links to the settings', async () => {
    const page = renderPage(<PrivacyLine kind="log" />);
    expect(await screen.findByText(/Only you can read what you write here\./)).toBeInTheDocument();
    expect(within(screen.getByTestId('privacy-line')).getByRole('link', { name: 'Change who can read it' })).toHaveAttribute('href', '/settings/account');
    page.unmount();
    vi.mocked(growthApi.getEntryPrivacy).mockResolvedValue(all);
    renderPage(<PrivacyLine kind="log" />);
    expect(await screen.findByText(/can be read by you and by: the AI assistant in this app, Claude\./)).toBeInTheDocument();
  });

  it('promises nothing when it could not check', async () => {
    vi.mocked(growthApi.getEntryPrivacy).mockRejectedValue(new Error('Down'));
    renderPage(<PrivacyLine kind="criticism" />);
    expect(await screen.findByText(/We could not check who can read this now/)).toBeInTheDocument();
  });
});

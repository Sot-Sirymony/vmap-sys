import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as goalApi from '../../api/goalApi';
import * as growthApi from '../../api/growthApi';
import * as stepApi from '../../api/stepApi';
import * as visionAreaApi from '../../api/visionAreaApi';
import { DailyLogPage } from '../../pages/DailyLogPage';
import { renderPage } from '../../test/render';
import type { DailyLog } from '../../types/growth';

vi.mock('../../api/growthApi');
vi.mock('../../api/goalApi');
vi.mock('../../api/stepApi');
vi.mock('../../api/visionAreaApi');
vi.mock('../../api/dailyPlanApi');

/** V137 (BRD 137). The Khmer here is made-up test text, never scripture. */
const joined = { textKm: 'សាកល្បងពីរ', kmFrom: 2, kmTo: 3 };
const chapterText = [
  { verse: 1, text: 'First verse.', textKm: 'សាកល្បងមួយ', kmFrom: 1, kmTo: 1 },
  { verse: 2, text: 'Second verse.', ...joined },
  { verse: 3, text: 'Third verse.', ...joined },
  { verse: 4, text: 'Fourth verse.' },
];

function aLog(overrides: Partial<DailyLog> = {}): DailyLog {
  return {
    date: '2026-12-24', today: '2026-12-24', timeZone: 'UTC', timeZoneSaved: true, chapter: 24, chapterText,
    entry: null, verseOfDay: null, suggestedStep: null, currentDreamId: null, currentDreamTitle: null,
    read: false, captured: false, planned: false, reflected: false, complete: false, streak: 0,
    khmer: { version: 'Test version', notice: 'Test notice' }, ...overrides,
  };
}

const choice = (name: string) => screen.findByRole('button', { name, pressed: undefined });

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  vi.mocked(visionAreaApi.listVisionAreas).mockResolvedValue([]);
  vi.mocked(goalApi.listGoals).mockResolvedValue([]);
  vi.mocked(stepApi.listSteps).mockResolvedValue([]);
  vi.mocked(growthApi.getTopThree).mockResolvedValue({
    date: '2026-12-24', weekStart: '2026-12-21', items: [], taskDiligencePercent: null, rightThingCount: 0, rightThingFinished: 0,
  });
  vi.mocked(growthApi.getDailyLog).mockResolvedValue(aLog());
});

describe('V137 Proverbs in English and Khmer', () => {
  it('offers no choice until a Khmer text is loaded, even after Khmer was chosen', async () => {
    localStorage.setItem('vms.proverbsLanguage', 'km');
    vi.mocked(growthApi.getDailyLog).mockResolvedValue(aLog({ khmer: undefined, chapterText: [{ verse: 1, text: 'First verse.' }] }));
    renderPage(<DailyLogPage />);

    expect(await screen.findByText('First verse.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'ខ្មែរ' })).not.toBeInTheDocument();
  });

  it('switches the chapter at once, keeps the choice, and shows joined and missing verses', async () => {
    const page = renderPage(<DailyLogPage />);
    expect(await screen.findByText('First verse.')).toBeInTheDocument();
    expect(await choice('English')).toHaveAttribute('aria-pressed', 'true');

    await userEvent.click(await choice('ខ្មែរ'));

    expect(screen.getByText('សាកល្បងមួយ', { exact: false })).toBeInTheDocument();
    expect(screen.getByText('2–3')).toBeInTheDocument();
    expect(screen.getAllByText('សាកល្បងពីរ', { exact: false })).toHaveLength(1);
    expect(screen.getByText('Fourth verse.')).toHaveAttribute('lang', 'en');
    expect(screen.getByText('In English')).toBeInTheDocument();
    expect(screen.getByText('Test notice')).toBeInTheDocument();
    expect(screen.getByText(/Test version/)).toBeInTheDocument();
    expect(growthApi.getDailyLog).toHaveBeenCalledTimes(1);

    // A second press on the chosen language keeps it.
    await userEvent.click(await choice('ខ្មែរ'));
    expect(await choice('ខ្មែរ')).toHaveAttribute('aria-pressed', 'true');

    page.unmount();
    renderPage(<DailyLogPage />);
    expect(await screen.findByText('Test notice')).toBeInTheDocument();
  });

  it('keeps the chosen verse and the typed words through a switch', async () => {
    renderPage(<DailyLogPage />);
    await userEvent.click(await screen.findByRole('button', { name: /Third verse\./ }));
    await userEvent.click(screen.getByRole('button', { name: 'Capture this verse' }));
    await userEvent.type(await screen.findByLabelText(/In my own words/), 'My words');
    expect(screen.getByTestId('picked-verse-text')).toHaveTextContent('Third verse.');

    await userEvent.click(screen.getByRole('button', { name: /^1\. / }));
    await userEvent.click(await choice('ខ្មែរ'));

    // Verse 3 is part of the joined line, so that line is the chosen one.
    expect(screen.getByRole('button', { name: /សាកល្បងពីរ/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('picked-verse-text')).toHaveTextContent('សាកល្បងពីរ');
    expect(screen.getByLabelText(/In my own words/)).toHaveValue('My words');
    expect(screen.getByLabelText(/Reference/)).toHaveValue('Proverbs 24:3');

    await userEvent.click(screen.getByRole('button', { name: /សាកល្បងពីរ/ }));
    await waitFor(() => expect(screen.queryByTestId('picked-verse-text')).not.toBeInTheDocument());
  });

  it('shows the saved verse of the day in the chosen language, with the own words unchanged', async () => {
    localStorage.setItem('vms.proverbsLanguage', 'km');
    vi.mocked(growthApi.getDailyLog).mockResolvedValue(aLog({
      read: true, captured: false,
      verseOfDay: { id: 1, reference: 'Proverbs 24:2', ownWords: 'My words', ofTheDay: true, verseDate: '2026-12-24',
        chapter: 24, verseNumber: 2, verseText: 'Second verse.' },
      khmer: { version: 'Test version', notice: 'Test notice', verseOfDay: { verse: 2, text: 'Second verse.', ...joined } },
    }));
    renderPage(<DailyLogPage />);
    await userEvent.click(await screen.findByRole('button', { name: /^2\. / }));

    expect(screen.getAllByText('សាកល្បងពីរ').length).toBeGreaterThan(0);
    expect(screen.getByText('My words')).toBeInTheDocument();
    expect(screen.getByText('Proverbs 24:2', { selector: 'h6' })).toBeInTheDocument();
  });
});

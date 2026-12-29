import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as aiApi from '../api/aiApi';
import * as growthApi from '../api/growthApi';
import * as visionAreaApi from '../api/visionAreaApi';
import { renderPage } from '../test/render';
import type { Verse, VerseAssist } from '../types/growth';
import { khmerReference, sortVerses } from '../utils/verseKhmer';
import { VersesPage } from './VersesPage';

vi.mock('../api/aiApi');
vi.mock('../api/growthApi');
vi.mock('../api/visionAreaApi');

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});

const SOURCE = 'a'.repeat(64);

function aVerse(overrides: Partial<Verse> = {}): Verse {
  return {
    id: 7, reference: 'Proverbs 3:5', ownWords: 'Trust, do not lean on myself', whyMatters: 'For hard days', ofTheDay: false,
    verseDate: '2026-12-29', createdAt: '2026-12-29T00:00:00Z', chapter: 3, verseNumber: 5, verseText: 'Trust in the LORD.',
    source: SOURCE, translation: null, ...overrides,
  } as Verse;
}

const aDraft = (overrides: Partial<VerseAssist> = {}): VerseAssist => ({
  verseText: 'ខគម្ពីរ', ownWords: 'ពាក្យខ្ញុំ', whyMatters: 'ថ្ងៃលំបាក', alreadyKhmer: [], source: SOURCE, ...overrides,
});

const kept = { verseText: 'ខដែលរក្សា', ownWords: 'ពាក្យរក្សា', whyMatters: null, edited: false, outOfDate: true, source: SOURCE };

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  vi.mocked(visionAreaApi.listVisionAreas).mockResolvedValue([]);
  vi.mocked(aiApi.getAiStatus).mockResolvedValue({ available: true, reason: 'OK', consentGiven: true, dailyLimit: 50, messagesLeftToday: 50 });
  vi.mocked(growthApi.listVerses).mockResolvedValue([aVerse()]);
  vi.mocked(growthApi.assistVerseKhmer).mockResolvedValue(aDraft());
  vi.mocked(growthApi.keepVerseTranslation).mockResolvedValue(aVerse());
  vi.mocked(growthApi.removeVerseTranslation).mockResolvedValue(aVerse());
  vi.mocked(growthApi.listProverbChapter).mockResolvedValue([{ verse: 1, text: 'My son, do not forget.' }]);
  vi.mocked(growthApi.createVerse).mockResolvedValue(aVerse());
});

describe('V136 Verse Library in Khmer', () => {
  it('sends nothing until Translate, then keeps what the person accepts', async () => {
    const user = userEvent.setup();
    renderPage(<VersesPage />);

    await user.click(await screen.findByRole('button', { name: 'Translate to Khmer' }));
    expect(screen.getByText(/Claude is sent the reference/)).toBeInTheDocument();
    expect(growthApi.assistVerseKhmer).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Translate' }));
    const words = await screen.findByRole('textbox', { name: 'In my own words (ខ្មែរ)' });
    expect(words).toHaveValue('ពាក្យខ្ញុំ');
    expect(screen.getByText('AI translation · check it before you rely on it')).toBeInTheDocument();
    expect(screen.getByText('Not a published Khmer Bible version')).toBeInTheDocument();

    fireEvent.change(words, { target: { value: 'ពាក្យកែ' } });
    await user.click(screen.getByRole('button', { name: 'Keep' }));
    await waitFor(() => expect(growthApi.keepVerseTranslation).toHaveBeenCalledWith(expect.anything(), 7,
      { verseText: 'ខគម្ពីរ', ownWords: 'ពាក្យកែ', whyMatters: 'ថ្ងៃលំបាក', edited: true, source: SOURCE }));
  });

  it('offers a new wording without replacing kept text, and explains a word', async () => {
    const user = userEvent.setup();
    vi.mocked(growthApi.listVerses).mockResolvedValue([aVerse({ translation: kept })]);
    renderPage(<VersesPage />);
    expect(await screen.findByText('The English changed since this translation.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Edit Khmer' }));
    await user.click(screen.getByRole('button', { name: 'Simpler words' }));
    await screen.findByText('New wording');
    expect(screen.getByRole('textbox', { name: 'In my own words (ខ្មែរ)' })).toHaveValue('ពាក្យរក្សា');
    await user.click(screen.getByRole('button', { name: 'Use this' }));
    expect(screen.getByRole('textbox', { name: 'In my own words (ខ្មែរ)' })).toHaveValue('ពាក្យខ្ញុំ');

    vi.mocked(growthApi.assistVerseKhmer).mockResolvedValue(aDraft({ explanation: 'មានន័យថាជឿ' }));
    await user.type(screen.getByRole('textbox', { name: 'A word to explain' }), 'trust');
    await user.click(screen.getByRole('button', { name: 'Explain a word' }));
    expect(await screen.findByText('មានន័យថាជឿ')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Discard' }));
    expect(growthApi.keepVerseTranslation).not.toHaveBeenCalled();
  });

  it('shows the kept Khmer, copies it and removes it after a question', async () => {
    const user = userEvent.setup();
    const copied = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    vi.mocked(growthApi.listVerses).mockResolvedValue([aVerse({ translation: { ...kept, edited: true, outOfDate: false } })]);
    renderPage(<VersesPage />);

    await user.click(await screen.findByRole('button', { name: 'Show Khmer' }));
    expect(screen.getByText('ខដែលរក្សា')).toHaveAttribute('lang', 'km');
    expect(screen.getByText(/Edited by you/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Copy' }));
    expect(copied).toHaveBeenCalledWith('សុភាសិត 3:5\nខដែលរក្សា\nពាក្យរក្សា');
    await user.click(screen.getByRole('button', { name: 'Show original' }));
    expect(screen.getByText('Trust in the LORD.')).toHaveAttribute('lang', 'en');

    await user.click(screen.getByRole('button', { name: 'Remove translation' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Remove translation' }));
    await waitFor(() => expect(growthApi.removeVerseTranslation).toHaveBeenCalledWith(expect.anything(), 7));
  });

  it('says why the assistant cannot be used, and shows a failure with Try again', async () => {
    const user = userEvent.setup();
    vi.mocked(aiApi.getAiStatus).mockResolvedValue({ available: false, reason: 'NO_CONSENT', consentGiven: false, dailyLimit: 50, messagesLeftToday: 50 });
    const first = renderPage(<VersesPage />);
    expect(await screen.findByText('Allow AI in Account settings to translate.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Translate to Khmer' })).toBeDisabled();
    first.unmount();

    localStorage.setItem('vms.verseKhmerNotice', 'seen');
    vi.mocked(aiApi.getAiStatus).mockResolvedValue({ available: true, reason: 'OK', consentGiven: true, dailyLimit: 50, messagesLeftToday: 50 });
    vi.mocked(growthApi.assistVerseKhmer).mockRejectedValueOnce(new Error('No answer came.'))
      .mockResolvedValueOnce(aDraft({ crisisReply: 'Please reach out now.' }));
    renderPage(<VersesPage />);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Translate to Khmer' })).toBeEnabled());
    await user.click(screen.getByRole('button', { name: 'Translate to Khmer' }));
    expect(await screen.findByText('No answer came.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Please reach out now.')).toBeInTheDocument();
  });

  it('adds a verse picked from Proverbs', async () => {
    const user = userEvent.setup();
    vi.mocked(growthApi.listVerses).mockResolvedValue([]);
    renderPage(<VersesPage />);
    expect(await screen.findByRole('link', { name: 'Open the Daily Log' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Add a verse' }));
    await user.click(screen.getByRole('combobox', { name: 'Proverbs chapter' }));
    await user.click(await screen.findByRole('option', { name: '3' }));
    await waitFor(() => expect(growthApi.listProverbChapter).toHaveBeenCalledWith(expect.anything(), 3));
    await user.click(screen.getByRole('combobox', { name: 'Proverbs verse' }));
    await user.click(await screen.findByRole('option', { name: /My son/ }));
    await user.type(screen.getByRole('textbox', { name: /In my own words/ }), 'Remember');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(growthApi.createVerse).toHaveBeenCalledWith(expect.anything(),
      expect.objectContaining({ reference: 'Proverbs 3:1', chapter: 3, verseNumber: 1 })));
  });

  it('names Proverbs in Khmer and sorts', () => {
    expect(khmerReference('Proverbs 16:3')).toBe('សុភាសិត 16:3');
    expect(khmerReference('Psalm 1:1')).toBe('Psalm 1:1');
    const list = [aVerse({ id: 1, chapter: 16, verseNumber: 3 }), aVerse({ id: 2, chapter: null, verseNumber: null }), aVerse({ id: 3 })];
    expect(sortVerses(list, 'proverbs').map((verse) => verse.id)).toEqual([3, 1, 2]);
    expect(sortVerses(list, 'oldest').map((verse) => verse.id)).toEqual([3, 2, 1]);
  });
});

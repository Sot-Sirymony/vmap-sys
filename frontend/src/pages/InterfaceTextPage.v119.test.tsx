import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as aiAdminApi from '../api/aiAdminApi';
import * as aiApi from '../api/aiApi';
import * as uiTextApi from '../api/uiTextApi';
import { currentLocation, renderPage } from '../test/render';
import { InterfaceTextPage } from './InterfaceTextPage';

vi.mock('../api/uiTextApi');
vi.mock('../api/aiApi');
vi.mock('../api/aiAdminApi');
// A short list, so that each test is about the page and not about thousands of lines.
vi.mock('../i18n/km', () => ({
  km: { Today: 'ថ្ងៃនេះ', Tomorrow: 'Tomorrow', '{count} found': 'រកឃើញ {count}', of: 'នៃ',
    ...Object.fromEntries(Array.from({ length: 60 }, (_, index) => [`Zebra number ${index + 100}`, `ប្រយោគ ${index + 100}`])) },
}));

const override = (id: number, sourceText: string, text: string) => ({ id, language: 'km' as const, sourceText, text, updatedAt: '2026-12-01T00:00:00Z' });
const open = (route = '/?lang=km') => renderPage(<InterfaceTextPage />, { role: 'ADMIN', route });
const line = (name: RegExp) => screen.findByRole('button', { name });
const box = (source: string) => screen.getByRole('textbox', { name: `Text for "${source}"` });

describe('InterfaceTextPage V119', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(uiTextApi.listUiTextOverrides).mockResolvedValue([]);
    vi.mocked(aiApi.getAiStatus).mockResolvedValue({ reason: 'OFF' } as never);
  });

  it('AC-119-19: lists the texts without Khmer, saves one, and Undo takes it back; the list is in the address', async () => {
    vi.mocked(uiTextApi.saveUiTextOverride).mockResolvedValue(override(7, 'Tomorrow', 'ស្អែក'));
    vi.mocked(uiTextApi.resetUiTextOverride).mockResolvedValue(undefined);
    open();
    await userEvent.click(await screen.findByRole('button', { name: 'No Khmer yet (1)' }));
    expect(currentLocation()).toBe('/?lang=km&show=missing');
    expect(screen.getByText('1 found')).toBeInTheDocument();
    await userEvent.click(await line(/^Tomorrow/));
    await userEvent.clear(box('Tomorrow'));
    await userEvent.type(box('Tomorrow'), 'ស្អែក');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Saved. People see it when they load VMS again.')).toBeInTheDocument();
    const row = await line(/^Tomorrow ?ស្អែក/);
    expect(row).toHaveFocus();
    expect(row).toHaveTextContent('Changed');
    expect(row).toHaveAttribute('aria-expanded', 'false');

    vi.mocked(uiTextApi.resetUiTextOverride).mockRejectedValueOnce(new Error('Not now.'));
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(await screen.findByText('Not now.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(await screen.findByText('The text is back as it was.')).toBeInTheDocument();
    expect(uiTextApi.resetUiTextOverride).toHaveBeenLastCalledWith('token', 7);
  });

  it('opens the filter of the address, and Undo of a reset puts the earlier change back', async () => {
    vi.mocked(uiTextApi.listUiTextOverrides).mockResolvedValue([override(3, 'Today', 'ថ្ងៃនេះណា')]);
    vi.mocked(uiTextApi.resetUiTextOverride).mockResolvedValue(undefined);
    vi.mocked(uiTextApi.saveUiTextOverride).mockResolvedValue(override(4, 'Today', 'ថ្ងៃនេះណា'));
    open('/?lang=km&show=changed');
    expect(await screen.findByRole('button', { name: 'Changed (1)' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(await line(/^Today/));
    await userEvent.click(screen.getByRole('button', { name: 'Reset to default' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(uiTextApi.saveUiTextOverride).toHaveBeenCalledWith('token', 'km', 'Today', 'ថ្ងៃនេះណា'));
    expect(await line(/^Today ?ថ្ងៃនេះណា/)).toHaveTextContent('Changed');
  });

  it('AC-119-20: a lost or unknown placeholder is said while typing, and Save is off', async () => {
    open();
    await userEvent.click(await line(/^\{count\} found/));
    const field = box('{count} found');
    expect(field).toHaveFocus();
    await userEvent.clear(field);
    await userEvent.type(field, 'រកឃើញ {{cont}');
    expect(screen.getByText(/Missing: \{count\}\./)).toHaveTextContent('Not in the original: {cont}.');
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    await userEvent.clear(field);
    await userEvent.type(field, 'មាន {{count}');
    expect(screen.queryByText(/Missing/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
  });

  it('FR-119-02: another line, a search, a filter and a language ask before a changed text closes', async () => {
    open();
    await userEvent.click(await line(/^Today/));
    await userEvent.type(box('Today'), 'ណា');
    const ways: (() => Promise<void>)[] = [
      async () => userEvent.click(await line(/^Tomorrow/)),
      async () => userEvent.type(screen.getByRole('searchbox'), 's'),
      async () => userEvent.click(screen.getByRole('button', { name: /^Changed \(/ })),
      async () => {
        await userEvent.click(screen.getByRole('combobox', { name: 'Language' }));
        await userEvent.click(screen.getByRole('option', { name: 'English' }));
      },
    ];
    for (const way of ways) {
      await way();
      const question = screen.getByRole('dialog', { name: 'The text of "Today" is not saved.' });
      await userEvent.click(within(question).getByRole('button', { name: 'Stay on this page' }));
      await waitFor(() => expect(question).not.toBeInTheDocument());
      expect(box('Today')).toHaveValue('ថ្ងៃនេះណា');
    }
    await userEvent.click(await line(/^Tomorrow/));
    await userEvent.click(screen.getByRole('button', { name: 'Leave without saving' }));
    expect(await screen.findByRole('textbox', { name: 'Text for "Tomorrow"' })).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Text for "Today"' })).not.toBeInTheDocument();
    expect(uiTextApi.saveUiTextOverride).not.toHaveBeenCalled();
  });

  it('FR-119-26: more than 50 texts are reached; a refused save keeps the typing', async () => {
    vi.mocked(uiTextApi.saveUiTextOverride).mockRejectedValue(new Error('Too long.'));
    open();
    expect(await screen.findByText('Showing 50 of 64')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Show 50 more' }));
    expect(screen.getByText('64 found')).toBeInTheDocument();
    await userEvent.click(await line(/^Today/));
    await userEvent.type(box('Today'), 'ណា');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Too long.')).toBeInTheDocument();
    expect(box('Today')).toHaveValue('ថ្ងៃនេះណា');
  });

  it('keeps Suggest Khmer, as a draft in the box', async () => {
    vi.mocked(aiApi.getAiStatus).mockResolvedValue({ reason: 'OK' } as never);
    vi.mocked(aiAdminApi.translateToKhmer).mockResolvedValueOnce({ translations: ['ស្អែក'] }).mockResolvedValueOnce({ translations: [] });
    open();
    await userEvent.click(await line(/^Tomorrow/));
    await userEvent.click(await screen.findByRole('button', { name: 'Suggest Khmer' }));
    await waitFor(() => expect(box('Tomorrow')).toHaveValue('ស្អែក'));
    await userEvent.click(screen.getByRole('button', { name: 'Suggest Khmer' }));
    expect(await screen.findByText('No usable draft this time. Try again, or write it yourself.')).toBeInTheDocument();
  });

  it('says why the texts could not be loaded, with Try again', async () => {
    vi.mocked(uiTextApi.listUiTextOverrides).mockRejectedValueOnce(new Error('Server unavailable'));
    open('/?lang=en&show=missing');
    expect(await screen.findByText('Server unavailable')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    // "No Khmer yet" is only for Khmer.
    expect(await screen.findByRole('button', { name: 'All (64)' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByRole('button', { name: /^No Khmer yet/ })).not.toBeInTheDocument();
  });
});

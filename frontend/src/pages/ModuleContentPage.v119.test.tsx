import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/apiClient';
import * as aiApi from '../api/aiApi';
import * as moduleContentApi from '../api/moduleContentApi';
import { expectErrorInDialog } from '../test/dialogErrors';
import { renderPage } from '../test/render';
import type { ModuleContent } from '../types/vision';
import { ModuleContentPage } from './ModuleContentPage';

vi.mock('../api/moduleContentApi');
vi.mock('../api/aiApi');
vi.mock('../api/aiAdminApi');

const module = (number: number, language: string, extra: Partial<ModuleContent> = {}): ModuleContent => ({
  number, position: number, language, translated: true, version: 1,
  title: language === 'km' ? `មេរៀន ${number}` : `Lesson ${number}`,
  summary: language === 'km' ? 'សង្ខេប' : 'Summary', guidance: 'G', exerciseInstructions: 'I', fields: [], ...extra,
});
const list = (language: string) => [1, 2, 3].map((number) => module(number, language));
const before = { title: 'Old lesson', summary: 'Old summary', guidance: 'Old G', exerciseInstructions: 'Old I', fields: [],
  replacedAt: '2026-12-20T08:00:00Z', replacedBy: 'Dara' };

const titleBox = () => screen.findByRole('textbox', { name: 'Title' });
const choose = async (language: string) => {
  await userEvent.click(screen.getByRole('combobox', { name: 'Language' }));
  await userEvent.click(screen.getByRole('option', { name: language }));
};
const phone = (matches: boolean) => vi.stubGlobal('matchMedia', (query: string) => ({
  matches: matches && query.includes('899.95'), media: query, addEventListener: () => undefined, removeEventListener: () => undefined,
  addListener: () => undefined, removeListener: () => undefined,
}));

/** V119 (FR-119-02 to FR-119-10, FR-119-31 to FR-119-33). */
describe('ModuleContentPage V119', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(moduleContentApi.listModuleContent).mockImplementation(async (_token, language) => list(language));
    vi.mocked(moduleContentApi.reorderModules).mockResolvedValue(undefined as never);
    vi.mocked(aiApi.getAiStatus).mockResolvedValue({ reason: 'OFF' } as never);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('AC-119-03: another module, another language and a link ask first; Stay keeps the typing', async () => {
    renderPage(<><Link to="/tasks">Tasks</Link><ModuleContentPage /></>, { role: 'ADMIN' });
    await userEvent.type(await titleBox(), ' ថ្មី');
    const asked = async () => {
      const question = screen.getByRole('dialog', { name: 'The Khmer text of "មេរៀន 1" is not saved.' });
      await userEvent.click(within(question).getByRole('button', { name: 'Stay on this page' }));
      await waitFor(() => expect(question).not.toBeInTheDocument());
      expect(await titleBox()).toHaveValue('មេរៀន 1 ថ្មី');
    };
    await userEvent.click(screen.getByRole('button', { name: '2. មេរៀន 2' }));
    await asked();
    await choose('English');
    await asked();
    await userEvent.click(screen.getByRole('link', { name: 'Tasks' }));
    await asked();
    expect(moduleContentApi.listModuleContent).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByRole('button', { name: '2. មេរៀន 2' }));
    await userEvent.click(screen.getByRole('button', { name: 'Leave without saving' }));
    expect(await titleBox()).toHaveValue('មេរៀន 2');
  });

  it('AC-119-06: a language that cannot be loaded shows no form; Try again and the other language work', async () => {
    renderPage(<ModuleContentPage />, { role: 'ADMIN' });
    await titleBox();
    vi.mocked(moduleContentApi.listModuleContent).mockRejectedValueOnce(new Error('Server unavailable'));
    await choose('English');
    expect(await screen.findByText('The English text could not be loaded.')).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Title' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await titleBox()).toHaveValue('Lesson 1');
    expect(screen.queryByText('The English text could not be loaded.')).not.toBeInTheDocument();
  });

  it('AC-119-07: on a slow connection the form waits for its language, and a late answer is thrown away', async () => {
    const answers: Record<string, (modules: ModuleContent[]) => void> = {};
    renderPage(<ModuleContentPage />, { role: 'ADMIN' });
    await titleBox();
    vi.mocked(moduleContentApi.listModuleContent).mockImplementation((_token, language) => new Promise((resolve) => { answers[language] = resolve; }));
    await choose('English');
    expect(screen.queryByRole('textbox', { name: 'Title' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Save the/ })).not.toBeInTheDocument();
    await choose('ខ្មែរ (Khmer)');
    answers.km(list('km'));
    expect(await titleBox()).toHaveValue('មេរៀន 1');
    answers.en(list('en'));
    await Promise.resolve();
    expect(await titleBox()).toHaveValue('មេរៀន 1');
  });

  it('AC-119-08: Khmer text in the English form asks once, and does not forbid it', async () => {
    vi.mocked(moduleContentApi.updateModuleContent).mockResolvedValue(module(1, 'en', { version: 2 }));
    renderPage(<ModuleContentPage />, { role: 'ADMIN' });
    await titleBox();
    await choose('English');
    await userEvent.type(await titleBox(), 'មេរៀននេះជាភាសាខ្មែរទាំងស្រុងណាស់');
    await userEvent.click(screen.getByRole('button', { name: 'Save the English text of module 1' }));
    const doubt = screen.getByRole('dialog', { name: 'This text for English is mostly Khmer.' });
    await userEvent.click(within(doubt).getByRole('button', { name: 'Back to the text' }));
    expect(moduleContentApi.updateModuleContent).not.toHaveBeenCalled();
    await waitFor(() => expect(doubt).not.toBeInTheDocument());
    await userEvent.click(screen.getByRole('button', { name: 'Save the English text of module 1' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save anyway' }));
    expect(moduleContentApi.updateModuleContent).toHaveBeenCalledWith('token', 1, 'en', expect.objectContaining({ version: 1 }));
    expect(await screen.findByText('Saved.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save the English text of module 1' })).toBeDisabled();
    // FR-119-11: the message goes when something is changed again.
    await userEvent.type(await titleBox(), '!');
    expect(screen.queryByText('Saved.')).not.toBeInTheDocument();
  });

  it('NFR-119-02: when someone else was faster, the typing stays and the newest text is offered', async () => {
    vi.mocked(moduleContentApi.updateModuleContent).mockRejectedValue(new ApiError('Someone else changed this text in the meantime.', 409));
    renderPage(<ModuleContentPage />, { role: 'ADMIN' });
    await userEvent.type(await titleBox(), ' ថ្មី');
    await userEvent.click(screen.getByRole('button', { name: /^Save the/ }));
    expect(await screen.findByText('Someone else changed this text in the meantime.')).toBeInTheDocument();
    expect(await titleBox()).toHaveValue('មេរៀន 1 ថ្មី');
    vi.mocked(moduleContentApi.listModuleContent).mockResolvedValue([module(1, 'km', { title: 'ពីអ្នកផ្សេង', version: 2 })]);
    await userEvent.click(screen.getByRole('button', { name: 'Load the newest text' }));
    await userEvent.click(screen.getByRole('button', { name: 'Leave without saving' }));
    expect(await screen.findByDisplayValue('ពីអ្នកផ្សេង')).toBeInTheDocument();
  });

  it('AC-119-09: brings back the text from before, after showing both', async () => {
    const now = module(1, 'en', { previous: before });
    vi.mocked(moduleContentApi.listModuleContent).mockImplementation(async (_token, language) => (language === 'en' ? [now] : list('km')));
    vi.mocked(moduleContentApi.restoreModuleContent).mockRejectedValueOnce(new Error('Not now.'))
      .mockResolvedValue(module(1, 'en', { ...before, version: 2, previous: { ...before, title: 'Lesson 1' } }));
    renderPage(<ModuleContentPage />, { role: 'ADMIN' });
    await titleBox();
    expect(screen.queryByRole('button', { name: 'Bring back the text from before' })).not.toBeInTheDocument();
    await choose('English');
    await userEvent.click(await screen.findByRole('button', { name: 'Bring back the text from before' }));
    const dialog = screen.getByRole('dialog', { name: 'Bring back the text from before' });
    expect(within(dialog).getByRole('region', { name: 'The text from before' })).toHaveTextContent('Old lesson');
    expect(within(dialog).getByRole('region', { name: 'The text of now' })).toHaveTextContent('Lesson 1');
    expect(dialog).toHaveTextContent(/It was replaced on .* by Dara\./);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Bring back this text' }));
    await expectErrorInDialog('Not now.');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Bring back this text' }));
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(moduleContentApi.restoreModuleContent).toHaveBeenLastCalledWith('token', 1, 'en', 1);
    expect(await titleBox()).toHaveValue('Old lesson');
  });

  it('AC-119-04, AC-119-21: the order is a draft, by arrow or by place, and never touches the typed text', async () => {
    renderPage(<ModuleContentPage />, { role: 'ADMIN' });
    await userEvent.type(await titleBox(), ' ថ្មី');
    await userEvent.click(screen.getByRole('combobox', { name: 'Place of មេរៀន 3' }));
    await userEvent.click(screen.getByRole('option', { name: '1' }));
    expect(screen.getByRole('button', { name: '1. មេរៀន 3' })).toBeInTheDocument();
    expect(screen.getByText('មេរៀន 3 is now in place 1.')).toBeInTheDocument();
    expect(moduleContentApi.reorderModules).not.toHaveBeenCalled();
    const draft = screen.getByRole('region', { name: 'Order changed, not saved' });
    await userEvent.click(within(draft).getByRole('button', { name: 'Discard' }));
    expect(screen.getByRole('button', { name: '3. មេរៀន 3' })).toBeInTheDocument();

    // At the edge the focus goes to the arrow that still works.
    await userEvent.click(screen.getByRole('button', { name: 'Move មេរៀន 2 up' }));
    expect(screen.getByRole('button', { name: 'Move មេរៀន 2 down' })).toHaveFocus();
    await userEvent.click(screen.getByRole('button', { name: 'Save order' }));
    expect(moduleContentApi.reorderModules).toHaveBeenCalledWith('token', [2, 1, 3]);
    expect(await screen.findByText('Order saved.')).toBeInTheDocument();
    expect(await titleBox()).toHaveValue('មេរៀន 1 ថ្មី');
    expect(screen.getByRole('button', { name: 'Save the Khmer text of module 2' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(moduleContentApi.reorderModules).toHaveBeenLastCalledWith('token', [1, 2, 3]));
    expect(await titleBox()).toHaveValue('មេរៀន 1 ថ្មី');
  });

  it('FR-119-33: says which modules have no text in the language', async () => {
    vi.mocked(moduleContentApi.listModuleContent).mockResolvedValue([module(1, 'km'), module(2, 'km', { translated: false })]);
    renderPage(<ModuleContentPage />, { role: 'ADMIN' });
    await titleBox();
    expect(screen.getAllByText('No Khmer text yet')).toHaveLength(1);
  });

  it('AC-119-22: on a phone the list comes first, a press opens the form, and the way back keeps the typing', async () => {
    phone(true);
    renderPage(<ModuleContentPage />, { role: 'ADMIN' });
    await userEvent.click(await screen.findByRole('button', { name: '2. មេរៀន 2' }));
    expect(screen.queryByRole('region', { name: 'Order' })).not.toBeInTheDocument();
    await userEvent.type(await titleBox(), ' ថ្មី');
    await userEvent.click(screen.getByRole('button', { name: 'Back to the modules' }));
    expect(screen.queryByRole('textbox', { name: 'Title' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '2. មេរៀន 2' })).toHaveFocus();
    await userEvent.click(screen.getByRole('button', { name: '2. មេរៀន 2' }));
    expect(await titleBox()).toHaveValue('មេរៀន 2 ថ្មី');
  });
});

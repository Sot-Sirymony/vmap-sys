import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as helperApi from '../api/helperApi';
import * as partnerApi from '../api/partnerApi';
import { pageOf } from '../test/apiMocks';
import { aPartner } from '../test/builders';
import { currentLocation, renderPage } from '../test/render';
import type { Helper } from '../types/vision';
import { HelpersPage } from './HelpersPage';

vi.mock('../api/helperApi');
vi.mock('../api/partnerApi');

function helper(overrides: Partial<Helper> = {}): Helper {
  return {
    id: 1, code: 'H-001', category: 'KNOWLEDGE', kind: 'BOOK', name: 'Research Design', details: 'Chapter 4 on gaps',
    linkUrl: 'https://example.com/book', partnerId: null, partnerName: null, partnerArchived: false, archived: false,
    openObstacles: 2, toAsk: 1, asked: 0, helping: 1, done: 0, ...overrides,
  };
}

function renderCategory(slug: string) {
  return renderPage(<HelpersPage />, { route: `/helpers/${slug}`, path: '/helpers/:category' });
}

describe('HelpersPage (V38, D-38-8)', { timeout: 30000 }, () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(helperApi.listHelpers).mockResolvedValue(pageOf([helper()]));
    vi.mocked(partnerApi.listPartners).mockResolvedValue(pageOf([aPartner({ id: 9, name: 'Dr Lina' })]));
  });

  it('lists the category\'s helpers with their open obstacles and help counts', async () => {
    renderCategory('knowledge');
    expect(await screen.findByRole('heading', { name: 'Research Design' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Mentor / Expert / Book / Course' })).toBeInTheDocument();
    expect(helperApi.listHelpers).toHaveBeenCalledWith('token', { category: 'KNOWLEDGE', includeArchived: false, size: 500 });
    expect(screen.getByLabelText('Help counts for Research Design')).toHaveTextContent('2 open obstacles · To ask: 1 · Asked: 0 · Helping: 1 · Done: 0');
    expect(screen.getByRole('link', { name: 'https://example.com/book' })).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('opens the obstacles a helper is on and links to each', async () => {
    vi.mocked(helperApi.getHelper).mockResolvedValue(helper({
      obstacles: [{ obstacleId: 44, title: 'Cannot define the gap', obstacleType: 'KNOWLEDGE', status: 'OPEN', helpStatus: 'HELPING', note: 'Reading ch. 4' }],
    }));
    renderCategory('knowledge');
    await userEvent.click(await screen.findByRole('button', { name: 'Show obstacles' }));
    const list = await screen.findByRole('list', { name: 'Obstacles Research Design helps with' });
    expect(within(list).getByRole('link', { name: 'Cannot define the gap' })).toHaveAttribute('href', '/obstacles?edit=44');
    expect(within(list).getByText(/Helping · Reading ch. 4/)).toBeInTheDocument();
  });

  it('adds a person helper in this category and links them to a partner (D-38-2)', async () => {
    vi.mocked(helperApi.listHelpers).mockResolvedValue(pageOf([]));
    vi.mocked(helperApi.createHelper).mockResolvedValue(helper({ id: 2, name: 'Dr Lina', kind: 'PERSON', category: 'DECISION' }));
    renderCategory('decision');
    expect(await screen.findByText('No helpers here yet. Add one, or add them from an obstacle.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Add helper' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add helper' });
    await userEvent.type(within(dialog).getByRole('textbox', { name: /^Name/ }), 'Dr Lina');
    expect(within(dialog).getByRole('combobox', { name: 'Category' })).toHaveTextContent('Advisor');
    await userEvent.click(within(dialog).getByRole('combobox', { name: 'Partner' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Dr Lina' }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add helper' }));
    await waitFor(() => expect(helperApi.createHelper).toHaveBeenCalledWith('token', expect.objectContaining({
      category: 'DECISION', kind: 'PERSON', name: 'Dr Lina', partnerId: 9, alsoAddAsPartner: false,
    })));
  });

  it('never offers a partner for a book, course or tool (D-38-2)', async () => {
    renderCategory('system');
    await screen.findByRole('heading', { name: 'Research Design' });
    await userEvent.click(screen.getByRole('button', { name: 'Add helper' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add helper' });
    expect(within(dialog).getByRole('combobox', { name: 'Kind' })).toHaveTextContent('Tool');
    expect(within(dialog).queryByRole('combobox', { name: 'Partner' })).not.toBeInTheDocument();
    expect(within(dialog).queryByRole('checkbox', { name: 'Also add as a partner' })).not.toBeInTheDocument();
  });

  it('archives, restores and deletes a helper for good only after confirming', async () => {
    vi.mocked(helperApi.archiveHelper).mockResolvedValue(undefined as never);
    renderCategory('knowledge');
    await userEvent.click(await screen.findByRole('button', { name: 'Archive' }));
    await waitFor(() => expect(helperApi.archiveHelper).toHaveBeenCalledWith('token', 1));

    vi.mocked(helperApi.listHelpers).mockResolvedValue(pageOf([helper({ archived: true })]));
    vi.mocked(helperApi.permanentlyDeleteHelper).mockResolvedValue(undefined as never);
    await userEvent.click(screen.getByRole('checkbox', { name: /Show archived/ }));
    await userEvent.click(await screen.findByRole('button', { name: 'Delete permanently' }));
    const confirm = await screen.findByRole('dialog', { name: 'Delete Research Design permanently?' });
    await userEvent.click(within(confirm).getByRole('button', { name: 'Delete permanently' }));
    await waitFor(() => expect(helperApi.permanentlyDeleteHelper).toHaveBeenCalledWith('token', 1));
  });

  it('writes a message to the partner a helper stands for', async () => {
    vi.mocked(helperApi.listHelpers).mockResolvedValue(pageOf([helper({ kind: 'PERSON', name: 'Dr Lina', partnerId: 9, partnerName: 'Dr Lina' })]));
    renderCategory('knowledge');
    await userEvent.click(await screen.findByRole('button', { name: 'Write a message' }));
    expect(currentLocation()).toContain('/communication?create=message&partnerId=9');
  });

  it('sends an unknown category to the first one', async () => {
    renderCategory('nonsense');
    await waitFor(() => expect(currentLocation()).toBe('/helpers/knowledge'));
  });
});

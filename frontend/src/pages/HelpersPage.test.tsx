import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as helperApi from '../api/helperApi';
import * as obstacleApi from '../api/obstacleApi';
import * as partnerApi from '../api/partnerApi';
import { pageOf } from '../test/apiMocks';
import { anObstacle, aPartner } from '../test/builders';
import { currentLocation, renderPage } from '../test/render';
import type { Helper } from '../types/vision';
import { HelpersCategoryRedirect, HelpersPage } from './HelpersPage';

vi.mock('../api/helperApi');
vi.mock('../api/obstacleApi');
vi.mock('../api/partnerApi');

function helper(overrides: Partial<Helper> = {}): Helper {
  return {
    id: 1, code: 'H-001', category: 'KNOWLEDGE', kind: 'BOOK', name: 'Research Design', details: 'Chapter 4 on gaps',
    linkUrl: 'https://example.com/book', partnerId: null, partnerName: null, partnerArchived: false, archived: false,
    openObstacles: 2, toAsk: 1, asked: 0, helping: 1, done: 0, ...overrides,
  };
}

function renderCategory(slug?: string) {
  return renderPage(<HelpersPage />, { route: slug ? `/helpers?category=${slug}` : '/helpers', path: '/helpers' });
}

const counts = { KNOWLEDGE: 3, SKILL: 0, TIME: 1, MONEY: 0, MOTIVATION: 0, PARTNER: 0, SYSTEM: 1, DECISION: 2, OTHER: 0 };

describe('HelpersPage (V38, V38.1)', { timeout: 30000 }, () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(helperApi.listHelpers).mockResolvedValue(pageOf([helper()]));
    vi.mocked(partnerApi.listPartners).mockResolvedValue(pageOf([aPartner({ id: 9, name: 'Dr Lina' })]));
    vi.mocked(helperApi.getHelperSummary).mockResolvedValue(counts);
  });

  it('shows every helper under All, with a count on each filter and the category on each card (D-38.1-2, D-38.1-3)', async () => {
    renderCategory();
    expect(await screen.findByRole('heading', { name: 'Research Design' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Helpers' })).toBeInTheDocument();
    expect(helperApi.listHelpers).toHaveBeenCalledWith('token', { category: undefined, includeArchived: false, size: 500 });
    const filter = screen.getByRole('group', { name: 'Category' });
    expect(await within(filter).findByRole('button', { name: 'All (7)' })).toHaveAttribute('aria-pressed', 'true');
    expect(within(filter).getByRole('button', { name: 'Advisor (2)' })).toHaveAttribute('aria-pressed', 'false');
    // Q-38.1-2: an empty category stays, showing what is missing.
    expect(within(filter).getByRole('button', { name: 'Technical expert or trainer (0)' })).toBeInTheDocument();
    expect(screen.getByText('Mentor / Expert / Book / Course', { selector: '.MuiChip-label' })).toBeInTheDocument();
  });

  it('narrows to one category from the filter and keeps it in the address (D-38.1-3, D-38.1-6)', async () => {
    renderCategory();
    await screen.findByRole('heading', { name: 'Research Design' });
    await userEvent.click(await screen.findByRole('button', { name: 'Advisor (2)' }));
    await waitFor(() => expect(currentLocation()).toBe('/helpers?category=decision'));
    await waitFor(() => expect(helperApi.listHelpers).toHaveBeenLastCalledWith('token', { category: 'DECISION', includeArchived: false, size: 500 }));
    expect(screen.getByRole('button', { name: 'Advisor (2)' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('For a decision obstacle: someone who can help you choose.')).toBeInTheDocument();
  });

  it('starts a new helper in the first category under All (D-38.1-4)', async () => {
    renderCategory();
    await screen.findByRole('heading', { name: 'Research Design' });
    await userEvent.click(screen.getByRole('button', { name: 'Add helper' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add helper' });
    expect(within(dialog).getByRole('combobox', { name: 'Category' })).toHaveTextContent('Mentor / Expert / Book / Course');
  });

  it('lists only one obstacle\'s helpers from ?obstacleId= and clears back to all helpers (V38.3)', async () => {
    vi.mocked(obstacleApi.getObstacle).mockResolvedValue(anObstacle({ id: 123, title: 'No time on weekdays' }));
    vi.mocked(helperApi.listHelpers).mockResolvedValue(pageOf([helper(), helper({ id: 2, name: 'Old course', archived: true })]));
    renderPage(<HelpersPage />, { route: '/helpers?obstacleId=123&category=decision', path: '/helpers' });
    expect(await screen.findByText('Showing helpers for Obstacle: No time on weekdays')).toBeInTheDocument();
    expect(helperApi.listHelpers).toHaveBeenCalledWith('token', { obstacleId: 123, includeArchived: true, size: 500 });
    expect(await screen.findByRole('heading', { name: 'Old course' })).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Category' })).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: /Show archived/ })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Show all helpers' }));
    await waitFor(() => expect(currentLocation()).toBe('/helpers'));
    await waitFor(() => expect(helperApi.listHelpers).toHaveBeenLastCalledWith('token', { category: undefined, includeArchived: false, size: 500 }));
    expect(screen.queryByText(/Showing helpers for Obstacle/)).not.toBeInTheDocument();
    expect(await screen.findByRole('group', { name: 'Category' })).toBeInTheDocument();
  });

  it('names the obstacle by its number when it cannot be read, and ignores a bad obstacleId (V38.3)', async () => {
    vi.mocked(obstacleApi.getObstacle).mockRejectedValue(new Error('Obstacle not found'));
    vi.mocked(helperApi.listHelpers).mockResolvedValue(pageOf([]));
    const { unmount } = renderPage(<HelpersPage />, { route: '/helpers?obstacleId=77', path: '/helpers' });
    expect(await screen.findByText('Showing helpers for Obstacle: #77')).toBeInTheDocument();
    expect(await screen.findByText('This obstacle has no helpers yet.')).toBeInTheDocument();
    unmount();

    renderPage(<HelpersPage />, { route: '/helpers?obstacleId=abc', path: '/helpers' });
    expect(await screen.findByText('No helpers here yet. Add one, or add them from an obstacle.')).toBeInTheDocument();
    expect(screen.queryByText(/Showing helpers for Obstacle/)).not.toBeInTheDocument();
  });

  it('reads an unknown category as All (D-38.1-5)', async () => {
    renderCategory('nonsense');
    await screen.findByRole('heading', { name: 'Research Design' });
    expect(helperApi.listHelpers).toHaveBeenCalledWith('token', { category: undefined, includeArchived: false, size: 500 });
    expect(await screen.findByRole('button', { name: 'All (7)' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('lists a category\'s helpers with their open obstacles and help counts', async () => {
    renderCategory('knowledge');
    expect(await screen.findByRole('heading', { name: 'Research Design' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mentor / Expert / Book / Course (3)' })).toHaveAttribute('aria-pressed', 'true');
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

  it('shows the Code after the Helper ID and fills it in from the provider for a new helper (V38.2)', async () => {
    vi.mocked(helperApi.listHelpers).mockResolvedValue(pageOf([helper({ code: 'H-052', referenceCode: 'U01' }), helper({ id: 2, name: 'Plain book' })]));
    vi.mocked(helperApi.suggestHelperReferenceCode).mockResolvedValue({ referenceCode: 'U02' });
    vi.mocked(helperApi.createHelper).mockResolvedValue(helper({ id: 3, name: 'Scrum course' }));
    renderCategory('knowledge');
    expect(await screen.findByText(/Helper ID: H-052 · Code: U01/)).toBeInTheDocument();
    expect(screen.getByText(/Helper ID: H-001 · Code: —/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Add helper' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add helper' });
    await userEvent.type(within(dialog).getByRole('textbox', { name: /^Name/ }), 'Scrum course');
    await userEvent.type(within(dialog).getByRole('textbox', { name: /^Details/ }), 'Udemy | Instructor');
    const code = within(dialog).getByRole('textbox', { name: /^Code/ });
    await waitFor(() => expect(helperApi.suggestHelperReferenceCode).toHaveBeenLastCalledWith('token', expect.any(String), 'Udemy | Instructor'));
    await waitFor(() => expect(code).toHaveValue('U02'));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add helper' }));
    await waitFor(() => expect(helperApi.createHelper).toHaveBeenCalledWith('token', expect.objectContaining({ referenceCode: 'U02' })));
  });

  it('keeps a Code the user cleared blank (V38.2)', async () => {
    vi.mocked(helperApi.suggestHelperReferenceCode).mockResolvedValue({ referenceCode: 'B01' });
    vi.mocked(helperApi.createHelper).mockResolvedValue(helper({ id: 3 }));
    renderCategory('knowledge');
    await userEvent.click(await screen.findByRole('button', { name: 'Add helper' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add helper' });
    const code = within(dialog).getByRole('textbox', { name: /^Code/ });
    await waitFor(() => expect(code).toHaveValue('B01'));
    await userEvent.clear(code);
    await userEvent.type(within(dialog).getByRole('textbox', { name: /^Name/ }), 'A book');
    await userEvent.type(within(dialog).getByRole('textbox', { name: /^Details/ }), 'More');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add helper' }));
    await waitFor(() => expect(helperApi.createHelper).toHaveBeenCalledWith('token', expect.objectContaining({ referenceCode: undefined })));
    expect(code).toHaveValue('');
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

  it('opens the old category address on the one page with that category chosen (D-38.1-5)', async () => {
    renderPage(<HelpersCategoryRedirect />, { route: '/helpers/time', path: '/helpers/:category' });
    await waitFor(() => expect(currentLocation()).toBe('/helpers?category=time'));
  });
});

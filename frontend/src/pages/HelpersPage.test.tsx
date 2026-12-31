import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { expectErrorInDialog } from '../test/dialogErrors';
import * as helperApi from '../api/helperApi';
import * as obstacleApi from '../api/obstacleApi';
import * as partnerApi from '../api/partnerApi';
import * as storyApi from '../api/storyApi';
import * as followUpsDueApi from '../api/followUpsDueApi';
import { pageOf } from '../test/apiMocks';
import { anObstacle, aPartner } from '../test/builders';
import { currentLocation, renderPage } from '../test/render';
import type { Helper } from '../types/vision';
import { HelpersCategoryRedirect, HelpersPage } from './HelpersPage';

vi.mock('../api/helperApi');
vi.mock('../api/obstacleApi');
vi.mock('../api/partnerApi');
vi.mock('../api/storyApi');
vi.mock('../api/followUpsDueApi');

// V48: every page here shows the journey header, which counts follow-ups due.
beforeEach(() => vi.mocked(followUpsDueApi.listFollowUpsDue).mockResolvedValue([]));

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
    // These tests read the cards of the List view; the Table view has its own tests below (V38.4).
    localStorage.clear();
    localStorage.setItem('vms.helpers.view', JSON.stringify('list'));
    vi.mocked(helperApi.listHelpers).mockResolvedValue(pageOf([helper()]));
    vi.mocked(partnerApi.listPartners).mockResolvedValue(pageOf([aPartner({ id: 9, name: 'Dr Lina' })]));
    vi.mocked(helperApi.getHelperSummary).mockResolvedValue(counts);
  });

  it('shows every helper under All, with a count on each filter and the category on each card (D-38.1-2, D-38.1-3)', async () => {
    renderCategory();
    expect(await screen.findByRole('heading', { name: 'Research Design' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Resources' })).toBeInTheDocument();
    expect(helperApi.listHelpers).toHaveBeenCalledWith('token', { category: undefined, includeArchived: false, size: 500 });
    const filter = screen.getByRole('combobox', { name: 'Helps with' });
    await waitFor(() => expect(filter).toHaveAttribute('placeholder', 'All'));
    expect(filter).toHaveValue('');
    await userEvent.click(filter);
    expect(await screen.findByRole('option', { name: 'Decision (2)' })).toBeInTheDocument();
    // Q-38.1-2: an empty category stays, showing what is missing.
    expect(screen.getByRole('option', { name: 'Skill (0)' })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(screen.getByText('Knowledge', { selector: '.MuiChip-label' })).toBeInTheDocument();
  });

  it('narrows to one category from the filter and keeps it in the address (D-38.1-3, D-38.1-6)', async () => {
    renderCategory();
    await screen.findByRole('heading', { name: 'Research Design' });
    await userEvent.click(screen.getByRole('combobox', { name: 'Helps with' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Decision (2)' }));
    await waitFor(() => expect(currentLocation()).toBe('/helpers?category=decision'));
    await waitFor(() => expect(helperApi.listHelpers).toHaveBeenLastCalledWith('token', { category: 'DECISION', includeArchived: false, size: 500 }));
    expect(screen.getByRole('combobox', { name: 'Helps with' })).toHaveValue('Decision (2)');
    expect(screen.getByText('For a decision obstacle: someone who can help you choose.')).toBeInTheDocument();
  });

  it('starts a new helper in the first category under All (D-38.1-4)', async () => {
    renderCategory();
    await screen.findByRole('heading', { name: 'Research Design' });
    await userEvent.click(screen.getByRole('button', { name: 'Add resource' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add resource' });
    expect(within(dialog).getByRole('combobox', { name: 'Helps with' })).toHaveTextContent('Knowledge');
  });

  it('lists only one obstacle\'s helpers from ?obstacleId= and clears back to all helpers (V38.3)', async () => {
    vi.mocked(obstacleApi.getObstacle).mockResolvedValue(anObstacle({ id: 123, title: 'No time on weekdays' }));
    vi.mocked(helperApi.listHelpers).mockResolvedValue(pageOf([helper(), helper({ id: 2, name: 'Old course', archived: true })]));
    renderPage(<HelpersPage />, { route: '/helpers?obstacleId=123&category=decision', path: '/helpers' });
    expect(await screen.findByText('Showing who can help with this obstacle: No time on weekdays')).toBeInTheDocument();
    expect(helperApi.listHelpers).toHaveBeenCalledWith('token', { obstacleId: 123, includeArchived: true, size: 500 });
    expect(await screen.findByRole('heading', { name: 'Old course' })).toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Helps with' })).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: /Show archived/ })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Show all resources' }));
    await waitFor(() => expect(currentLocation()).toBe('/helpers'));
    await waitFor(() => expect(helperApi.listHelpers).toHaveBeenLastCalledWith('token', { category: undefined, includeArchived: false, size: 500 }));
    expect(screen.queryByText(/Showing helpers for Obstacle/)).not.toBeInTheDocument();
    expect(await screen.findByRole('combobox', { name: 'Helps with' })).toBeInTheDocument();
  });

  it('names the obstacle by its number when it cannot be read, and ignores a bad obstacleId (V38.3)', async () => {
    vi.mocked(obstacleApi.getObstacle).mockRejectedValue(new Error('Obstacle not found'));
    vi.mocked(helperApi.listHelpers).mockResolvedValue(pageOf([]));
    const { unmount } = renderPage(<HelpersPage />, { route: '/helpers?obstacleId=77', path: '/helpers' });
    expect(await screen.findByText('Showing who can help with this obstacle: #77')).toBeInTheDocument();
    expect(await screen.findByText('Nobody and nothing is linked to this obstacle yet.')).toBeInTheDocument();
    unmount();

    renderPage(<HelpersPage />, { route: '/helpers?obstacleId=abc', path: '/helpers' });
    expect(await screen.findByText('No resources here yet. Add one, or add them from an obstacle.')).toBeInTheDocument();
    expect(screen.queryByText(/Showing helpers for Obstacle/)).not.toBeInTheDocument();
    // V78 (FR-78-08): the empty state's button is an outline button that opens the form.
    const first = screen.getByRole('button', { name: 'Add your first resource' });
    expect(first).toHaveClass('MuiButton-outlined');
    await userEvent.click(first);
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
  });

  it('reads an unknown category as All (D-38.1-5)', async () => {
    renderCategory('nonsense');
    await screen.findByRole('heading', { name: 'Research Design' });
    expect(helperApi.listHelpers).toHaveBeenCalledWith('token', { category: undefined, includeArchived: false, size: 500 });
    await waitFor(() => expect(screen.getByRole('combobox', { name: 'Helps with' })).toHaveAttribute('placeholder', 'All'));
    expect(screen.getByRole('combobox', { name: 'Helps with' })).toHaveValue('');
  });

  it('lists a category\'s helpers with their open obstacles and help counts', async () => {
    renderCategory('knowledge');
    expect(await screen.findByRole('heading', { name: 'Research Design' })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('combobox', { name: 'Helps with' })).toHaveValue('Knowledge (3)'));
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

  it('adds a task for a helper from its obstacle list, then shows the task (V38.9)', async () => {
    const opened = helper({
      obstacles: [{ obstacleId: 44, title: 'Cannot define the gap', obstacleType: 'KNOWLEDGE', status: 'OPEN', helpStatus: 'TO_ASK', note: null }],
    });
    vi.mocked(helperApi.getHelper).mockResolvedValueOnce(opened).mockResolvedValueOnce(helper({
      obstacles: [{ obstacleId: 44, title: 'Cannot define the gap', obstacleType: 'KNOWLEDGE', status: 'OPEN', helpStatus: 'ASKED', note: null,
        action: { kind: 'TASK', id: 90, title: 'Read Research Design', status: 'NOT_STARTED', progressPercent: 0, archived: false,
          stepId: 7, goalId: 3, dreamId: 1 } }],
    }));
    vi.mocked(obstacleApi.createHelperAction).mockResolvedValue(anObstacle({ id: 44 }));
    renderCategory('knowledge');
    await userEvent.click(await screen.findByRole('button', { name: 'Show obstacles' }));
    const list = await screen.findByRole('list', { name: 'Obstacles Research Design helps with' });
    await userEvent.click(within(list).getByRole('button', { name: 'Add task' }));
    const dialog = await screen.findByRole('dialog', { name: 'Take action with Research Design' });
    expect(within(dialog).getByRole('textbox', { name: 'Title' })).toHaveValue('Read Research Design');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add task' }));
    await waitFor(() => expect(obstacleApi.createHelperAction).toHaveBeenCalledWith('token', 44, 1, expect.objectContaining({ kind: 'TASK' })));
    expect(await screen.findByRole('link', { name: 'Read Research Design' })).toHaveAttribute('href', '/dreams/1?edit=task-90');
  });

  it('adds a person helper in this category and links them to a partner (D-38-2)', async () => {
    vi.mocked(helperApi.listHelpers).mockResolvedValue(pageOf([]));
    vi.mocked(helperApi.createHelper).mockResolvedValue(helper({ id: 2, name: 'Dr Lina', kind: 'PERSON', category: 'DECISION' }));
    renderCategory('decision');
    expect(await screen.findByText('No resources here yet. Add one, or add them from an obstacle.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Add resource' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add resource' });
    await userEvent.type(within(dialog).getByRole('textbox', { name: /^Name/ }), 'Dr Lina');
    expect(within(dialog).getByRole('combobox', { name: 'Helps with' })).toHaveTextContent('Decision');
    await userEvent.click(within(dialog).getByRole('combobox', { name: 'Person' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Dr Lina' }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add resource' }));
    await waitFor(() => expect(helperApi.createHelper).toHaveBeenCalledWith('token', expect.objectContaining({
      category: 'DECISION', kind: 'PERSON', name: 'Dr Lina', partnerId: 9, alsoAddAsPartner: false,
    }), expect.any(String)));
  });

  it('says when a new person was linked to a partner already there (V80 FR-80-02)', async () => {
    vi.mocked(helperApi.listHelpers).mockResolvedValue(pageOf([]));
    vi.mocked(helperApi.createHelper).mockResolvedValue(helper({
      id: 2, name: 'Dr Lina', kind: 'PERSON', category: 'DECISION', partnerId: 9, partnerName: 'Dr Lina', partnerMatched: true,
    }));
    renderCategory('decision');
    await userEvent.click(await screen.findByRole('button', { name: 'Add resource' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add resource' });
    await userEvent.type(within(dialog).getByRole('textbox', { name: /^Name/ }), 'dr lina');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add resource' }));
    expect(await screen.findByText('Linked to Dr Lina in your people.')).toBeInTheDocument();
  });

  it('asks for the name first and adds a person as a new partner from the Partner choice (FR-70-09)', async () => {
    vi.mocked(helperApi.listHelpers).mockResolvedValue(pageOf([]));
    vi.mocked(helperApi.createHelper).mockResolvedValue(helper({ id: 2, name: 'Dr Lina', kind: 'PERSON', category: 'DECISION' }));
    renderCategory('decision');
    await userEvent.click(await screen.findByRole('button', { name: 'Add resource' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add resource' });
    const fields = within(dialog).getAllByRole('textbox');
    expect(fields[0]).toHaveAccessibleName(/^Name/);
    expect(within(dialog).queryByRole('checkbox', { name: 'Also add as a partner' })).not.toBeInTheDocument();
    await userEvent.type(within(dialog).getByRole('textbox', { name: /^Name/ }), 'Dr Lina');
    await userEvent.click(within(dialog).getByRole('combobox', { name: 'Person' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Add as a new person' }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add resource' }));
    await waitFor(() => expect(helperApi.createHelper).toHaveBeenCalledWith('token', expect.objectContaining({
      name: 'Dr Lina', partnerId: null, alsoAddAsPartner: true,
    }), expect.any(String)));
  });

  it('shows the Code after the Resource ID and fills it in from the provider for a new helper (V38.2)', async () => {
    vi.mocked(helperApi.listHelpers).mockResolvedValue(pageOf([helper({ code: 'H-052', referenceCode: 'U01' }), helper({ id: 2, name: 'Plain book' })]));
    vi.mocked(helperApi.suggestHelperReferenceCode).mockResolvedValue({ referenceCode: 'U02' });
    vi.mocked(helperApi.createHelper).mockResolvedValue(helper({ id: 3, name: 'Scrum course' }));
    renderCategory('knowledge');
    expect(await screen.findByText(/Resource ID: H-052 · Code: U01/)).toBeInTheDocument();
    expect(screen.getByText(/Resource ID: H-001 · Code: —/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Add resource' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add resource' });
    await userEvent.type(within(dialog).getByRole('textbox', { name: /^Name/ }), 'Scrum course');
    await userEvent.type(within(dialog).getByRole('textbox', { name: /^Details/ }), 'Udemy | Instructor');
    const code = within(dialog).getByRole('textbox', { name: /^Code/ });
    await waitFor(() => expect(helperApi.suggestHelperReferenceCode).toHaveBeenLastCalledWith('token', expect.any(String), 'Udemy | Instructor'));
    await waitFor(() => expect(code).toHaveValue('U02'));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add resource' }));
    await waitFor(() => expect(helperApi.createHelper).toHaveBeenCalledWith('token', expect.objectContaining({ referenceCode: 'U02' }), expect.any(String)));
  });

  it('keeps a Code the user cleared blank (V38.2)', async () => {
    vi.mocked(helperApi.suggestHelperReferenceCode).mockResolvedValue({ referenceCode: 'B01' });
    vi.mocked(helperApi.createHelper).mockResolvedValue(helper({ id: 3 }));
    renderCategory('knowledge');
    await userEvent.click(await screen.findByRole('button', { name: 'Add resource' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add resource' });
    const code = within(dialog).getByRole('textbox', { name: /^Code/ });
    // FR-70-09: nothing is filled in before there is a provider in Details.
    expect(code).toHaveValue('');
    await userEvent.type(within(dialog).getByRole('textbox', { name: /^Name/ }), 'A book');
    await userEvent.type(within(dialog).getByRole('textbox', { name: /^Details/ }), 'Book shop');
    await waitFor(() => expect(code).toHaveValue('B01'));
    await userEvent.clear(code);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add resource' }));
    await waitFor(() => expect(helperApi.createHelper).toHaveBeenCalledWith('token', expect.objectContaining({ referenceCode: undefined }), expect.any(String)));
    expect(code).toHaveValue('');
  });

  it('never offers a partner for a book, course or tool (D-38-2)', async () => {
    renderCategory('system');
    await screen.findByRole('heading', { name: 'Research Design' });
    await userEvent.click(screen.getByRole('button', { name: 'Add resource' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add resource' });
    expect(within(dialog).getByRole('combobox', { name: 'Kind' })).toHaveTextContent('Tool');
    expect(within(dialog).queryByRole('combobox', { name: 'Person' })).not.toBeInTheDocument();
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

describe('HelpersPage Table and List views (V38.4)', { timeout: 30000 }, () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.mocked(helperApi.listHelpers).mockResolvedValue(pageOf([
      helper({ code: 'H-052', referenceCode: 'U01', name: 'Agile Crash Course', kind: 'COURSE', partnerName: null }),
      helper({ id: 2, code: 'H-053', name: 'Dr Lina', kind: 'PERSON', partnerId: 9, partnerName: 'Dr Lina', linkUrl: null, details: null }),
    ]));
    vi.mocked(partnerApi.listPartners).mockResolvedValue(pageOf([aPartner({ id: 9, name: 'Dr Lina' })]));
    vi.mocked(helperApi.getHelperSummary).mockResolvedValue(counts);
  });

  it('shows a table by default with the Resource ID, Code and counts in columns', async () => {
    renderCategory();
    const table = await screen.findByRole('table');
    expect(screen.getByRole('button', { name: 'Table' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'List' })).toHaveAttribute('aria-pressed', 'false');
    const headers = within(table).getAllByRole('columnheader').map((cell) => cell.textContent);
    // V38.11: the first column holds the tick boxes. V48 (FR-48-15): the IDs are chosen columns.
    expect(headers[1]).toBe('Name');
    expect(headers).not.toContain('Resource ID');
    await userEvent.click(screen.getByRole('button', { name: 'Columns' }));
    await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Resource ID' }));
    await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Code' }));
    await userEvent.keyboard('{Escape}');
    const course = within(table).getByRole('row', { name: /Agile Crash Course/ });
    expect(within(course).getByText('H-052')).toBeInTheDocument();
    expect(within(course).getByText('U01')).toBeInTheDocument();
    expect(within(course).getByRole('link', { name: 'Open the link for Agile Crash Course' })).toHaveAttribute('href', 'https://example.com/book');
    expect(within(table).getByRole('row', { name: /Dr Lina/ })).toHaveTextContent('—');
    expect(screen.queryByRole('heading', { name: 'Agile Crash Course' })).not.toBeInTheDocument();
  });

  it('switches to the list of cards, remembers it, and opens a helper\'s obstacles from the table menu', async () => {
    vi.mocked(helperApi.getHelper).mockResolvedValue(helper({
      code: 'H-052', name: 'Agile Crash Course',
      obstacles: [{ obstacleId: 44, title: 'Cannot run a sprint', obstacleType: 'SKILL', status: 'OPEN', helpStatus: 'ASKED', note: null }],
    }));
    const { unmount } = renderCategory();
    await screen.findByRole('table');
    await userEvent.click(screen.getByRole('button', { name: 'Actions for Agile Crash Course' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Show obstacles' }));
    const dialog = await screen.findByRole('dialog', { name: 'Obstacles Agile Crash Course helps with' });
    expect(within(dialog).getByRole('link', { name: 'Cannot run a sprint' })).toHaveAttribute('href', '/obstacles?edit=44');
    await userEvent.keyboard('{Escape}');

    await userEvent.click(screen.getByRole('button', { name: 'List' }));
    expect(await screen.findByRole('heading', { name: 'Agile Crash Course' })).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    unmount();

    renderCategory();
    expect(await screen.findByRole('heading', { name: 'Agile Crash Course' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'List' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('writes a message from the table row menu', async () => {
    renderCategory();
    await screen.findByRole('table');
    await userEvent.click(screen.getByRole('button', { name: 'Actions for Dr Lina' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Write a message' }));
    await waitFor(() => expect(currentLocation()).toContain('/communication?create=message&partnerId=9'));
  });

  describe('ticking several helpers (V38.11)', () => {
    it('archives the ticked helpers together from the table, after confirming', async () => {
      vi.mocked(helperApi.archiveHelper).mockResolvedValue(undefined as never);
      renderCategory();
      await screen.findByRole('table');
      await userEvent.click(screen.getByRole('checkbox', { name: 'Select Agile Crash Course' }));
      await userEvent.click(screen.getByRole('checkbox', { name: 'Select Dr Lina' }));
      await userEvent.click(screen.getByRole('button', { name: 'Archive selected (2)' }));
      const confirm = await screen.findByRole('dialog', { name: 'Archive selected' });
      await userEvent.click(within(confirm).getByRole('button', { name: 'Archive' }));
      await waitFor(() => expect(helperApi.archiveHelper).toHaveBeenCalledTimes(2));
      expect(helperApi.archiveHelper).toHaveBeenCalledWith('token', 1);
      expect(helperApi.archiveHelper).toHaveBeenCalledWith('token', 2);
    });

    it('restores or deletes ticked archived helpers, and names the ones that failed', async () => {
      vi.mocked(helperApi.listHelpers).mockResolvedValue(pageOf([
        helper({ id: 1, code: 'H-052', name: 'Agile Crash Course', archived: true }),
        helper({ id: 2, code: 'H-053', name: 'Old book', archived: true }),
      ]));
      vi.mocked(helperApi.restoreHelper).mockResolvedValueOnce(undefined as never).mockRejectedValueOnce(new Error('nope'));
      vi.mocked(helperApi.permanentlyDeleteHelper).mockResolvedValue(undefined as never);
      renderCategory();
      await screen.findByRole('table');
      await userEvent.click(screen.getByRole('checkbox', { name: 'Select Agile Crash Course' }));
      await userEvent.click(screen.getByRole('checkbox', { name: 'Select Old book' }));
      expect(screen.queryByRole('button', { name: /Archive selected/ })).not.toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Restore selected (2)' }));
      await userEvent.click(within(await screen.findByRole('dialog', { name: 'Restore selected' })).getByRole('button', { name: 'Restore' }));
      await waitFor(() => expect(helperApi.restoreHelper).toHaveBeenCalledTimes(2));
      // V94 (FR-94-27, FR-94-30): the question names the one that failed, and it stays selected.
      const refused = await expectErrorInDialog('1 of 2 restored.');
      expect(refused.getByRole('listitem')).toHaveTextContent('Old book: nope');
      await userEvent.click(refused.getByRole('button', { name: 'Close' }));
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

      await userEvent.click(screen.getByRole('button', { name: 'Delete permanently (1)' }));
      const confirm = await screen.findByRole('dialog', { name: 'Delete permanently' });
      await userEvent.click(within(confirm).getByRole('button', { name: 'Delete permanently' }));
      await waitFor(() => expect(helperApi.permanentlyDeleteHelper).toHaveBeenCalledWith('token', 2));
    });

    it('ticks cards in the list view and acts on them from a toolbar', async () => {
      localStorage.setItem('vms.helpers.view', JSON.stringify('list'));
      vi.mocked(helperApi.archiveHelper).mockResolvedValue(undefined as never);
      renderCategory();
      await screen.findByRole('heading', { name: 'Agile Crash Course' });
      expect(screen.queryByRole('toolbar', { name: 'Selected resources' })).not.toBeInTheDocument();
      await userEvent.click(screen.getByRole('checkbox', { name: 'Select Dr Lina' }));
      const toolbar = screen.getByRole('toolbar', { name: 'Selected resources' });
      expect(toolbar).toHaveTextContent('1 selected');
      await userEvent.click(within(toolbar).getByRole('button', { name: 'Archive selected (1)' }));
      await userEvent.click(within(await screen.findByRole('dialog', { name: 'Archive selected' })).getByRole('button', { name: 'Archive' }));
      await waitFor(() => expect(helperApi.archiveHelper).toHaveBeenCalledWith('token', 2));
      await waitFor(() => expect(screen.queryByRole('toolbar', { name: 'Selected resources' })).not.toBeInTheDocument());
    });

    it('clears the ticks from the list toolbar', async () => {
      localStorage.setItem('vms.helpers.view', JSON.stringify('list'));
      renderCategory();
      await screen.findByRole('heading', { name: 'Agile Crash Course' });
      await userEvent.click(screen.getByRole('checkbox', { name: 'Select Agile Crash Course' }));
      await userEvent.click(screen.getByRole('button', { name: 'Clear selection' }));
      expect(screen.getByRole('checkbox', { name: 'Select Agile Crash Course' })).not.toBeChecked();
    });
  });
});

describe('HelpersPage filters', { timeout: 30000 }, () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.mocked(helperApi.listHelpers).mockResolvedValue(pageOf([
      helper({ code: 'H-052', referenceCode: 'U01', name: 'Agile Crash Course', kind: 'COURSE', details: 'Udemy sprint basics', toAsk: 1, helping: 0 }),
      helper({ id: 2, code: 'H-053', name: 'Dr Lina', kind: 'PERSON', partnerId: 9, partnerName: 'Dr Lina', linkUrl: null, details: null, toAsk: 0, helping: 1 }),
    ]));
    vi.mocked(partnerApi.listPartners).mockResolvedValue(pageOf([aPartner({ id: 9, name: 'Dr Lina' })]));
    vi.mocked(helperApi.getHelperSummary).mockResolvedValue(counts);
  });

  async function pick(label: string, option: string) {
    await userEvent.click(screen.getByRole('combobox', { name: label }));
    await userEvent.click(await screen.findByRole('option', { name: option }));
  }

  it('searches name, code and details', async () => {
    renderCategory();
    const table = await screen.findByRole('table');
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search helpers' }), 'sprint');
    expect(within(table).getByRole('row', { name: /Agile Crash Course/ })).toBeInTheDocument();
    expect(within(table).queryByRole('row', { name: /Dr Lina/ })).not.toBeInTheDocument();
  });

  it('narrows by kind, help status and partner link, and clears them all', async () => {
    renderCategory();
    await screen.findByRole('table');
    await pick('Kind', 'Person');
    expect(screen.getByRole('row', { name: /Dr Lina/ })).toBeInTheDocument();
    expect(screen.queryByRole('row', { name: /Agile Crash Course/ })).not.toBeInTheDocument();

    await pick('Help status', 'Helping');
    expect(screen.getByRole('row', { name: /Dr Lina/ })).toBeInTheDocument();

    await pick('Person', 'No person');
    expect(screen.getByText('No resources match these filters.')).toBeInTheDocument();
  });

  it('shows help counts as chips that apply the help status filter, like the other list pages', async () => {
    renderCategory();
    await screen.findByRole('table');
    await userEvent.click(screen.getByRole('button', { name: 'Helping 1' }));
    expect(screen.getByRole('combobox', { name: 'Help status' })).toHaveValue('Helping');
    expect(screen.getByRole('row', { name: /Dr Lina/ })).toBeInTheDocument();
    expect(screen.queryByRole('row', { name: /Agile Crash Course/ })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Helping 1' }));
    expect(screen.getByRole('row', { name: /Agile Crash Course/ })).toBeInTheDocument();
  });
});

describe('HelpersPage, getting unstuck (V48)', { timeout: 30000 }, () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.mocked(helperApi.listHelpers).mockResolvedValue(pageOf([helper(), helper({ id: 2, code: 'H-002', name: 'Dr Lina', kind: 'PERSON', toAsk: 0, helping: 0, partnerId: 9, partnerName: 'Dr Lina' })]));
    vi.mocked(partnerApi.listPartners).mockResolvedValue(pageOf([aPartner({ id: 9, name: 'Dr Lina' })]));
    vi.mocked(helperApi.getHelperSummary).mockResolvedValue(counts);
    vi.mocked(followUpsDueApi.listFollowUpsDue).mockResolvedValue([]);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('shows how far the help has got in one line, and opens a helper in the drawer (FR-48-04, FR-48-15)', async () => {
    vi.mocked(helperApi.getHelper).mockResolvedValue(helper());
    vi.mocked(storyApi.getStory).mockResolvedValue({ kind: 'helper', id: 1, obstacles: [], helpers: [], partners: [], messages: [], contacts: [], actions: [] });
    renderCategory();
    expect(await screen.findByLabelText('Help counts for Research Design')).toHaveTextContent(/^1 to ask · 1 helping$/);
    expect(screen.getByLabelText('Help counts for Dr Lina')).toHaveTextContent('Not asked yet');
    await userEvent.click(screen.getByRole('button', { name: 'Research Design' }));
    const drawer = await screen.findByRole('dialog', { name: 'Research Design' });
    await userEvent.click(within(drawer).getByRole('button', { name: 'Edit' }));
    expect(await screen.findByRole('dialog', { name: 'Edit resource' })).toBeInTheDocument();
  });

  it('opens a helper to edit from the address, loading it when it is not listed', async () => {
    vi.mocked(helperApi.getHelper).mockResolvedValue(helper({ id: 77, name: 'An archived course' }));
    renderPage(<HelpersPage />, { route: '/helpers?edit=77', path: '/helpers' });
    expect(await screen.findByRole('dialog', { name: 'Edit resource' })).toBeInTheDocument();
    expect(helperApi.getHelper).toHaveBeenCalledWith('token', 77);
    await waitFor(() => expect(currentLocation()).toBe('/helpers'));
  });

  it('shows each helper as a card on a phone (FR-48-18)', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: true, media: query, onchange: null, addEventListener: vi.fn(), removeEventListener: vi.fn(),
      addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn(),
    }));
    renderCategory();
    expect(await screen.findByRole('button', { name: 'Dr Lina' })).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.getByText(/· Dr Lina$/)).toBeInTheDocument();
    expect(screen.getByText('Not asked yet')).toBeInTheDocument();
  });

  it('lists only resources as a section of Who can help, and opens the form from ?create=helper (V80 FR-80-11, FR-80-12)', async () => {
    vi.mocked(helperApi.listHelpers).mockResolvedValue(pageOf([
      helper(), helper({ id: 2, code: 'H-002', kind: 'PERSON', name: 'Dr Lina', partnerId: 9, partnerName: 'Dr Lina' }),
    ]));
    renderPage(<HelpersPage embedded />, { route: '/helpers?create=helper', path: '/helpers' });
    expect(await screen.findByRole('dialog', { name: 'Add resource' })).toBeInTheDocument();
    expect(currentLocation()).toBe('/helpers');
    expect(await screen.findAllByText('Research Design')).not.toHaveLength(0);
    expect(screen.queryByText('Dr Lina', { selector: 'td, td *' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
  });
});

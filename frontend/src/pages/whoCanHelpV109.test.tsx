import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as communicationApi from '../api/communicationApi';
import * as helperApi from '../api/helperApi';
import * as partnerApi from '../api/partnerApi';
import * as dreamApi from '../api/dreamApi';
import * as goalApi from '../api/goalApi';
import * as stepApi from '../api/stepApi';
import * as taskApi from '../api/taskApi';
import * as visionAreaApi from '../api/visionAreaApi';
import * as profileApi from '../api/idealPartnerProfileApi';
import * as followUpsDueApi from '../api/followUpsDueApi';
import * as followUpApi from '../api/followUpApi';
import { answerEmptyLists } from '../test/apiMocks';
import { aPartner, aStep } from '../test/builders';
import { currentLocation, renderPage } from '../test/render';
import type { Helper, ObstacleType, Partner } from '../types/vision';
import { CommunicationBuilderPage } from './CommunicationBuilderPage';
import { HelpersPage } from './HelpersPage';
import { PartnersPage } from './PartnersPage';
import { WhoCanHelpPage } from './WhoCanHelpPage';

vi.mock('../api/communicationApi');
vi.mock('../api/helperApi');
vi.mock('../api/partnerApi');
vi.mock('../api/dreamApi');
vi.mock('../api/goalApi');
vi.mock('../api/stepApi');
vi.mock('../api/taskApi');
// V130: pickers ask for task names; here they come from the same made-up tasks.
vi.mock('../api/planNamesApi', () => ({
  listTaskLinks: async (token: string) => (await import('../api/taskApi')).listTasks(token),
  getPlanNames: async (token: string) => ({ tasks: await (await import('../api/taskApi')).listTasks(token) }),
}));
vi.mock('../api/visionAreaApi');
vi.mock('../api/idealPartnerProfileApi');
vi.mock('../api/followUpsDueApi');
vi.mock('../api/followUpApi');

const noHelpers: Record<ObstacleType, number> = {
  KNOWLEDGE: 0, SKILL: 0, TIME: 0, MONEY: 0, MOTIVATION: 0, PARTNER: 0, SYSTEM: 0, DECISION: 0, OTHER: 0,
};

/** One page of a longer list, as the server answers it. */
function slice<T>(all: T[], page: number, size: number) {
  return {
    content: all.slice(page * size, page * size + size), totalElements: all.length, totalPages: Math.ceil(all.length / size),
    page, size, first: page === 0, last: (page + 1) * size >= all.length, sort: [],
  };
}

const people = (count: number): Partner[] => Array.from({ length: count }, (_, index) => aPartner({ id: index + 1, name: `Person ${index + 1}` }));

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  answerEmptyLists([dreamApi, goalApi, stepApi, taskApi, visionAreaApi, profileApi, followUpsDueApi, followUpApi, helperApi, partnerApi,
    communicationApi], ['listPartners', 'listHelpers', 'listCommunicationMessages']);
  vi.mocked(helperApi.getHelperSummary).mockResolvedValue(noHelpers);
});

describe('V109 WP1: boards show every match', { timeout: 30000 }, () => {
  it.each([[37, false], [240, true]])('shows %i people on the board, up to 200 (AC-109-01, AC-109-02)', async (count, capped) => {
    const all = people(count);
    vi.mocked(partnerApi.listPartners).mockImplementation((_token, page = 0, size = 20) => Promise.resolve(slice(all, page, size)));
    const { container } = renderPage(<PartnersPage />, { route: '/partners', path: '/partners' });
    await screen.findByRole('button', { name: 'Person 1' });

    await userEvent.click(screen.getByRole('button', { name: /board/i }));

    await waitFor(() => expect(container.querySelectorAll('article.list-card')).toHaveLength(Math.min(count, 200)));
    if (capped) {
      expect(screen.getByText('Showing 200 of 240. Filter to see the rest.')).toBeInTheDocument();
    } else {
      expect(screen.queryByText(/Filter to see the rest/)).not.toBeInTheDocument();
    }
  });

  it('asks for every matching message when the board is chosen (AC-109-01)', async () => {
    const messages = Array.from({ length: 37 }, (_, index) => ({
      id: index + 1, subject: `Message ${index + 1}`, audience: 'Dara', status: 'DRAFT' as const, archived: false,
    }));
    vi.mocked(communicationApi.listCommunicationMessages)
      .mockImplementation((_token, page = 0, size = 20) => Promise.resolve(slice(messages as never[], page, size)));
    const { container } = renderPage(<CommunicationBuilderPage />, { route: '/communication', path: '/communication' });
    await screen.findByRole('button', { name: 'Message 1' });

    await userEvent.click(screen.getByRole('button', { name: /board/i }));

    await waitFor(() => expect(container.querySelectorAll('article.list-card')).toHaveLength(37));
  });
});

describe('V109 WP1: Resources tells the truth', { timeout: 30000 }, () => {
  it('says that a category has no resources, leads to the people and keeps the filters (AC-109-03)', async () => {
    vi.mocked(partnerApi.listPartners).mockImplementation((_token, _page, _size, _archived, _sort, _search, filters) =>
      Promise.resolve(slice(filters?.helpsWith === 'KNOWLEDGE' ? people(3) : [], 0, 1)));
    renderPage(<HelpersPage embedded />, { route: '/helpers?category=knowledge', path: '/helpers' });

    expect(await screen.findByText('No resources for Knowledge yet.')).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: '3 people help with this' })).toHaveAttribute('href', '/partners?helpsWith=KNOWLEDGE');
    expect(screen.queryByText('Add your first resource')).not.toBeInTheDocument();
    expect(helperApi.getHelperSummary).toHaveBeenCalledWith('token', { includeArchived: false, resourcesOnly: true });
    expect(screen.getByRole('button', { name: 'Add resource' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /clear all/i }));
    await waitFor(() => expect(currentLocation()).toBe('/helpers'));
    expect(await screen.findByText('No resources yet')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add your first resource' })).toBeInTheDocument();
  });

  it('offers no filter choice that can never match (AC-109-05)', async () => {
    renderPage(<HelpersPage embedded />, { route: '/helpers?category=knowledge', path: '/helpers' });
    await screen.findByText('No resources for Knowledge yet.');
    await userEvent.click(screen.getByRole('button', { name: /^filters/i }));

    expect(screen.queryByRole('combobox', { name: 'Person' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('combobox', { name: 'Kind' }));
    const options = within(await screen.findByRole('listbox')).getAllByRole('option').map((option) => option.textContent);
    expect(options).toContain('Book');
    expect(options).not.toContain('Person');
    expect(options).not.toContain('Organization');
  });

  it('keeps Person and Partner on the helpers of one obstacle (AC-109-05)', async () => {
    vi.mocked(helperApi.listHelpers).mockResolvedValue(slice([{
      id: 1, code: 'H-001', category: 'TIME', kind: 'PERSON', name: 'Dara', partnerId: 4, archived: false, partnerArchived: false,
      openObstacles: 1, toAsk: 1, asked: 0, helping: 0, done: 0,
    } as Helper], 0, 500));
    renderPage(<HelpersPage embedded />, { route: '/helpers?obstacleId=5&kind=PERSON', path: '/helpers' });

    expect(await screen.findByRole('button', { name: 'Dara' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /^filters/i }));
    expect(screen.getByRole('combobox', { name: 'Person' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Kind' })).toHaveValue('Person');
  });
});

describe('V109 WP3: finding who can help', { timeout: 30000 }, () => {
  it('filters People by the kind of obstacle and by the help, on the server, from the address (AC-109-16)', async () => {
    vi.mocked(partnerApi.listPartners).mockResolvedValue(slice(people(2), 0, 10));
    renderPage(<PartnersPage />, { route: '/partners?helpsWith=MONEY&help=ASKED', path: '/partners' });
    await screen.findByRole('button', { name: 'Person 1' });
    expect(partnerApi.listPartners).toHaveBeenLastCalledWith('token', 0, 10, false, 'id,desc', '',
      expect.objectContaining({ helpsWith: 'MONEY', help: 'ASKED' }));
  });

  it('adds a person from an ideal partner profile with its step chosen (AC-109-18)', async () => {
    vi.mocked(profileApi.listIdealPartnerProfiles).mockResolvedValue([{ id: 1, stepId: 7, requiredExperience: 'Survey work' } as never]);
    vi.mocked(stepApi.listSteps).mockResolvedValue([aStep({ id: 7, title: 'Search literature' })]);
    vi.mocked(partnerApi.listPartners).mockResolvedValue(slice(people(1), 0, 10));
    vi.mocked(partnerApi.createPartner).mockResolvedValue(aPartner());
    renderPage(<PartnersPage />, { route: '/partners', path: '/partners' });

    expect(await screen.findByRole('link', { name: 'Search literature' })).toHaveAttribute('href', '/steps?open=7');
    await userEvent.click(screen.getByRole('button', { name: 'Add a person' }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.type(within(dialog).getByRole('textbox', { name: /^Name/ }), 'Lina');
    await userEvent.click(within(dialog).getAllByRole('button', { name: 'Add person' }).at(-1)!);
    await waitFor(() => expect(partnerApi.createPartner).toHaveBeenCalledWith('token', expect.objectContaining({ relatedStepId: 7 }), expect.any(String)));
  });

  it.each([
    [false, 'Open Dara Sok', 'Dara Sok is already one of your people.'],
    [true, 'Restore Dara Sok', 'Dara Sok is in your archive.'],
  ])('leads to a person who is there already, archived: %s (AC-109-17)', async (archived, button, message) => {
    vi.mocked(partnerApi.listPartners).mockResolvedValue(slice([aPartner({ id: 8, name: 'Dara Sok', archived })], 0, 50));
    vi.mocked(partnerApi.restorePartner).mockResolvedValue(undefined as never);
    renderPage(<WhoCanHelpPage section="people" />, { route: '/partners', path: '/partners' });
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add to Who can help' });
    await userEvent.type(within(dialog).getByRole('textbox', { name: /Their name/ }), ' dara  sok ');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add' }));
    expect(await within(dialog).findByText(message)).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: button }));
    await waitFor(() => expect(currentLocation()).toBe('/partners/8'));
    expect(partnerApi.restorePartner).toHaveBeenCalledTimes(archived ? 1 : 0);
    expect(partnerApi.createPartner).not.toHaveBeenCalled();
  });
});

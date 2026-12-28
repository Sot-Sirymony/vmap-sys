import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as partnerApi from '../api/partnerApi';
import { pageOf } from '../test/apiMocks';
import { aPartner } from '../test/builders';
import { currentLocation, renderPage } from '../test/render';
import type { Helper, HelpStatus } from '../types/vision';
import { helpStateWords, obstacleHelpLine } from '../components/who-can-help/personHelpStatus';
import { WhoCanHelpPage } from './WhoCanHelpPage';

vi.mock('../api/partnerApi');
// The two sections have their own tests; here only which one shows, and how often People is built and asked to read again.
const peopleMounts = vi.fn();
const peopleReads = vi.fn();
vi.mock('./PartnersPage', async () => {
  const { useEffect } = await import('react');
  return {
    PartnersPage: ({ embedded, reloadKey }: { embedded?: boolean; reloadKey?: number }) => {
      useEffect(() => peopleMounts(), []);
      useEffect(() => { if (reloadKey) peopleReads(); }, [reloadKey]);
      return <p>People section{embedded ? ' (embedded)' : ''}</p>;
    },
  };
});
vi.mock('./HelpersPage', () => ({
  HelpersPage: ({ embedded }: { embedded?: boolean }) => <p>Resources section{embedded ? ' (embedded)' : ''}</p>,
}));

function helper(overrides: Partial<Helper> = {}): Helper {
  return {
    id: 1, code: 'H-001', category: 'KNOWLEDGE', kind: 'PERSON', name: 'Dara', partnerId: 3, partnerArchived: false, archived: false,
    openObstacles: 1, toAsk: 0, asked: 0, helping: 0, done: 0, ...overrides,
  };
}

describe('Who can help (V80 FR-80-11 to FR-80-14)', { timeout: 30000 }, () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(partnerApi.listPartners).mockResolvedValue(pageOf([aPartner({ id: 3, name: 'Dara  Sok' })]));
  });

  it('shows People at /partners and Resources at /helpers, with one Add', async () => {
    renderPage(<WhoCanHelpPage section="people" />, { route: '/partners?status=ACTIVE', path: '/partners' });
    expect(screen.getByRole('heading', { level: 1, name: 'Who can help' })).toBeInTheDocument();
    expect(screen.getByText('People section (embedded)')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'People' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Resources' })).toHaveAttribute('href', '/helpers');
    expect(screen.getAllByRole('button', { name: 'Add' })).toHaveLength(1);
  });

  it('opens the choice of person or resource from the address, once (V117 FR-117-25)', async () => {
    renderPage(<WhoCanHelpPage section="people" />, { route: '/who-can-help?create=who', path: '/who-can-help' });
    const dialog = await screen.findByRole('dialog', { name: 'Add to Who can help' });
    expect(within(dialog).getByRole('button', { name: 'Person' })).toBeInTheDocument();
    expect(currentLocation()).toBe('/who-can-help');
  });

  it('adds a person by name only, and not a second time', async () => {
    vi.mocked(partnerApi.createPartner).mockResolvedValue(aPartner({ id: 4, name: 'Lina' }));
    renderPage(<WhoCanHelpPage section="people" />, { route: '/who-can-help', path: '/who-can-help' });
    expect(peopleMounts).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    let dialog = await screen.findByRole('dialog', { name: 'Add to Who can help' });
    expect(within(dialog).getByRole('button', { name: 'Person' })).toHaveAttribute('aria-pressed', 'true');

    // Case and spaces do not make a new person.
    await userEvent.type(within(dialog).getByRole('textbox', { name: /Their name/ }), 'dara sok');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add' }));
    expect(await within(dialog).findByText('Dara Sok is already one of your people.')).toBeInTheDocument();
    expect(partnerApi.createPartner).not.toHaveBeenCalled();

    await userEvent.clear(within(dialog).getByRole('textbox', { name: /Their name/ }));
    await userEvent.type(within(dialog).getByRole('textbox', { name: /Their name/ }), 'Lina');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add' }));
    await waitFor(() => expect(partnerApi.createPartner).toHaveBeenCalledWith('token', { name: 'Lina', supportType: 'OTHER', status: 'TO_CONTACT' }, expect.any(String)));
    expect(await screen.findByText('Added Lina.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: 'Add to Who can help' })).not.toBeInTheDocument();
    // V120 (FR-120-05): the list reads again and is not rebuilt.
    expect(peopleReads).toHaveBeenCalledTimes(1);
    expect(peopleMounts).toHaveBeenCalledTimes(1);

    // More details opens the full partner form with the name.
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    dialog = await screen.findByRole('dialog', { name: 'Add to Who can help' });
    await userEvent.type(within(dialog).getByRole('textbox', { name: /Their name/ }), 'Sophea');
    await userEvent.click(within(dialog).getByRole('button', { name: 'More details' }));
    expect(currentLocation()).toBe('/partners?create=partner&status=TO_CONTACT&name=Sophea');
  });

  it('shows why adding a person failed', async () => {
    vi.mocked(partnerApi.listPartners).mockRejectedValue(new Error('Offline.'));
    renderPage(<WhoCanHelpPage section="people" />, { route: '/partners', path: '/partners' });
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add to Who can help' });
    await userEvent.type(within(dialog).getByRole('textbox', { name: /Their name/ }), 'Lina');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add' }));
    expect(await within(dialog).findByText('Offline.')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens the resource form from Add on Resources', async () => {
    renderPage(<WhoCanHelpPage section="resources" />, { route: '/helpers', path: '/helpers' });
    expect(screen.getByText('Resources section (embedded)')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add to Who can help' });
    expect(within(dialog).getByRole('button', { name: 'Resource' })).toHaveAttribute('aria-pressed', 'true');
    expect(within(dialog).queryByRole('button', { name: 'More details' })).not.toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Continue' }));
    expect(currentLocation()).toBe('/helpers?create=helper');
  });

  it('adds a person from Resources and goes to People', async () => {
    vi.mocked(partnerApi.createPartner).mockResolvedValue(aPartner({ id: 4, name: 'Lina' }));
    renderPage(<WhoCanHelpPage section="resources" />, { route: '/helpers', path: '/helpers' });
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add to Who can help' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Person' }));
    await userEvent.type(within(dialog).getByRole('textbox', { name: /Their name/ }), 'Lina');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add' }));
    await waitFor(() => expect(currentLocation()).toBe('/partners'));
  });

  it('says where the help stands, in words (FR-80-14, FR-109-18, FR-109-23)', () => {
    expect(helpStateWords({ helpStatus: 'ASKED', askedOn: '2026-12-14' })).toBe('Asked on 14 Dec 2026');
    expect(helpStateWords({ helpStatus: 'TO_ASK' })).toBe('To ask');
    const link = (name: string, helpStatus: HelpStatus, more = {}) => ({
      helperId: 1, code: 'H-001', name, kind: 'PERSON' as const, category: 'KNOWLEDGE' as const, helpStatus, archived: false, ...more,
    });
    expect(obstacleHelpLine([])).toBe('No one asked yet');
    expect(obstacleHelpLine([link('Dara', 'ASKED', { askedOn: '2026-12-14' })])).toBe('Asked Dara on 14 Dec 2026');
    expect(obstacleHelpLine([link('Dara', 'ASKED')])).toBe('Asked Dara');
    expect(obstacleHelpLine([link('A book', 'TO_ASK', { kind: 'BOOK' }), link('Dara', 'HELPING')])).toBe('Dara is helping +1 more');
    expect(obstacleHelpLine([link('Dara', 'DONE'), link('Lina', 'TO_ASK', { archived: true })])).toBe('Dara helped');
    expect(obstacleHelpLine([link('Dara', 'TO_ASK')])).toBe('To ask Dara');
    // V106: an answer of no comes after everything still open.
    expect(obstacleHelpLine([link('Dara', 'CANNOT_HELP')])).toBe('Dara cannot help');
    expect(obstacleHelpLine([link('Dara', 'CANNOT_HELP'), link('Lina', 'ASKED')])).toBe('Asked Lina +1 more');
  });
});

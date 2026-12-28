import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as partnerApi from '../api/partnerApi';
import { pageOf } from '../test/apiMocks';
import { aPartner } from '../test/builders';
import { currentLocation, renderPage } from '../test/render';
import type { Helper } from '../types/vision';
import { personHelpStatus } from '../components/who-can-help/personHelpStatus';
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

  it('says where each person\'s help stands, in words (FR-80-14)', () => {
    expect(personHelpStatus(3, [])).toBe('Not linked to an obstacle yet');
    expect(personHelpStatus(3, [helper({ done: 1 })])).toBe('Done');
    expect(personHelpStatus(3, [helper({ done: 1 }), helper({ id: 2, helping: 1 })])).toBe('Helping');
    expect(personHelpStatus(3, [helper({ helping: 1 }), helper({ id: 2, asked: 1, lastAskedOn: '2026-12-14' }),
      helper({ id: 3, asked: 1, lastAskedOn: '2026-12-01' })])).toBe('Asked on 14 Dec 2026');
    expect(personHelpStatus(3, [helper({ asked: 1 })])).toBe('Asked');
    expect(personHelpStatus(3, [helper({ asked: 1 }), helper({ id: 2, toAsk: 1 })])).toBe('To ask');
    // Another person's helper, or an archived one, does not count.
    expect(personHelpStatus(3, [helper({ partnerId: 4, toAsk: 1 }), helper({ id: 2, archived: true, helping: 1 })]))
      .toBe('Not linked to an obstacle yet');
  });
});

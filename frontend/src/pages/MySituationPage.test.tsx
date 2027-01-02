import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { listHelpers } from '../api/helperApi';
import { listPartners } from '../api/partnerApi';
import { confirmSituation, getCurrentSituation, getSituationShare, listSituationFiles, saveSituationFields, saveSituationPart } from '../api/situationApi';
import { renderPage } from '../test/render';
import type { CurrentSituation, SituationEntry } from '../types/situation';
import { MySituationPage } from './MySituationPage';

vi.mock('../api/situationApi');
vi.mock('../api/partnerApi');
vi.mock('../api/helperApi');

const EMPTY: CurrentSituation = {
  started: false, roleTitle: null, organisation: null, roleSince: null, duties: null, background: null, tools: null, limits: null,
  hoursPerWeek: null, entries: [], fields: [], noAiParts: [], privateParts: [], checkedAt: null, checkDue: false,
};
const skill: SituationEntry = {
  id: 5, kind: 'SKILL', title: 'Excel', details: null, startDate: null, endDate: null, evidence: null, source: 'TYPED', partnerId: null, helperId: null,
};
const part = (name: string) => within(screen.getByRole('region', { name }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getCurrentSituation).mockResolvedValue(EMPTY);
  vi.mocked(listSituationFiles).mockResolvedValue([]);
  // Without a coach there is nothing to share.
  vi.mocked(getSituationShare).mockResolvedValue({ available: false } as never);
  vi.mocked(listPartners).mockResolvedValue({ content: [{ id: 3, name: 'Dara' }] } as never);
  vi.mocked(listHelpers).mockResolvedValue({ content: [{ id: 4, name: 'English course' }] } as never);
});

describe('V134: My situation', () => {
  it('saves one part and keeps what is typed in another', async () => {
    vi.mocked(saveSituationPart).mockResolvedValue({ ...EMPTY, started: true, roleTitle: 'Data officer', noAiParts: ['WORK'] });
    renderPage(<MySituationPage />);
    await userEvent.type(await screen.findByLabelText(/^Current role/), 'Data officer');
    await userEvent.type(screen.getByLabelText(/^About you, in a few sentences/), 'From Battambang');
    await userEvent.click(part('Work').getByRole('checkbox', { name: "Don't send to AI" }));
    expect(part('Work').getByRole('status')).toHaveTextContent('Not saved yet');
    await userEvent.click(screen.getByRole('button', { name: 'Save Work' }));

    expect(saveSituationPart).toHaveBeenCalledWith('token', 'WORK', expect.objectContaining({ roleTitle: 'Data officer', noAi: true, keepPrivate: false }));
    await waitFor(() => expect(part('Work').getByRole('status')).toHaveTextContent('Saved'));
    expect(screen.getByLabelText(/^About you, in a few sentences/)).toHaveValue('From Battambang');
    expect(part('Background').getByRole('status')).toHaveTextContent('Not saved yet');
  });

  it('adds and removes rows, moves the focus to a new one, and leaves out an empty one', async () => {
    vi.mocked(getCurrentSituation).mockResolvedValue({ ...EMPTY, entries: [skill] });
    vi.mocked(saveSituationPart).mockResolvedValue(EMPTY);
    renderPage(<MySituationPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Add a skill' }));
    const names = part('Skills').getAllByLabelText(/^Skill/);
    expect(names[1]).toHaveFocus();
    await userEvent.type(names[1], 'Writing');
    await userEvent.click(screen.getByRole('button', { name: 'Add a skill' }));
    await userEvent.click(screen.getByRole('button', { name: 'Remove Excel' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save Skills' }));
    const sent = vi.mocked(saveSituationPart).mock.calls[0][2];
    expect(sent.entries.map((entry) => entry.title)).toEqual(['Writing']);
  });

  it('takes a person from Who can help, and dates for an earlier role', async () => {
    vi.mocked(saveSituationPart).mockResolvedValue(EMPTY);
    renderPage(<MySituationPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Add a person' }));
    await userEvent.selectOptions(await screen.findByLabelText(/^Choose someone you know, or type a name/), 'Dara');
    await userEvent.type(screen.getByLabelText(/^Hours a week for your plans/), '6');
    await userEvent.click(screen.getByRole('button', { name: 'Save Resources' }));
    expect(saveSituationPart).toHaveBeenCalledWith('token', 'RESOURCES', expect.objectContaining({
      hoursPerWeek: 6, entries: [expect.objectContaining({ kind: 'PERSON', title: 'Dara', partnerId: 3, helperId: null })],
    }));
    await userEvent.click(screen.getByRole('button', { name: 'Add an earlier role' }));
    expect(part('Work').getByLabelText(/^From/)).toBeInTheDocument();
  });

  it('saves own fields with a type, a currency and an effect, and stops at ten', async () => {
    const field = { id: 1, name: 'Licence', type: 'YES_NO' as const, value: 'YES', currency: null, effect: 'HELPS' as const, noAi: false, keepPrivate: false };
    vi.mocked(getCurrentSituation).mockResolvedValue({ ...EMPTY, fields: Array.from({ length: 9 }, (_x, id) => ({ ...field, id, name: `Field ${id}` })) });
    vi.mocked(saveSituationFields).mockResolvedValue(EMPTY);
    renderPage(<MySituationPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Add a field' }));
    expect(screen.getByText('You can have at most 10 fields of your own.')).toBeInTheDocument();
    const own = within(screen.getByRole('group', { name: 'Field 10' }));
    await userEvent.selectOptions(own.getByLabelText(/^Type of the field/), 'Money');
    await userEvent.type(own.getByLabelText(/^Value/), '200');
    await userEvent.selectOptions(own.getByLabelText(/^Currency/), 'KHR');
    await userEvent.selectOptions(own.getByLabelText(/^How does this affect your dreams?/), 'It limits');
    await userEvent.type(own.getByLabelText(/^Name of the field/), 'Tools');
    await userEvent.click(screen.getByRole('button', { name: 'Remove Field 0' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save Your own fields' }));
    const sent = vi.mocked(saveSituationFields).mock.calls[0][1];
    expect(sent).toHaveLength(9);
    expect(sent[8]).toMatchObject({ id: null, name: 'Tools', type: 'MONEY', value: '200', currency: 'KHR', effect: 'LIMITS' });
  });

  it('asks after thirty days if it is still right', async () => {
    vi.mocked(getCurrentSituation).mockResolvedValue({ ...EMPTY, started: true, checkedAt: '2026-11-01T08:00:00Z', checkDue: true });
    vi.mocked(confirmSituation).mockResolvedValue({ ...EMPTY, started: true, checkedAt: '2026-12-29T08:00:00Z', checkDue: false });
    renderPage(<MySituationPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Yes, still right' }));
    expect(await screen.findByText(/Last checked on/)).toBeInTheDocument();
    expect(screen.queryByText(/Is this still right/)).not.toBeInTheDocument();
  });

  it('says why a save was refused, and can load again after a failure', async () => {
    vi.mocked(getCurrentSituation).mockRejectedValueOnce(new Error('No answer'));
    vi.mocked(listPartners).mockRejectedValue(new Error('No answer'));
    vi.mocked(saveSituationPart).mockRejectedValue(new Error('The end date is before the start date.'));
    renderPage(<MySituationPage />);
    await userEvent.click(await screen.findByRole('button', { name: /Try again|Retry/ }));
    await userEvent.type(await screen.findByLabelText(/^Main duties/), 'Reports');
    await userEvent.click(screen.getByRole('button', { name: 'Save Work' }));
    expect(await screen.findByText(/The end date is before the start date/)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Main duties/)).toHaveValue('Reports');
  });
});

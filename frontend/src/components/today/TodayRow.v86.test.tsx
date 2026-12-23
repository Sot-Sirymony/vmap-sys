import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DailyPlanItem } from '../../types/vision';
import { TodayRow } from './TodayRow';

const TODAY = '2026-12-19';
const blocked: DailyPlanItem = {
  kind: 'TASK', id: 4, code: 'T-004', title: 'Book the venue', owner: 'Mentor', priority: 'HIGH', dueDate: '2026-12-15', status: 'BLOCKED',
  overdue: true, dreamId: 1, dreamTitle: 'Run a workshop', details: { blockerReason: 'No budget yet', helpers: 0, helpersAsked: 0 } as DailyPlanItem['details'],
};

function renderRow(item: DailyPlanItem, more: Partial<Parameters<typeof TodayRow>[0]> = {}) {
  const actions = { onDone: vi.fn(), onStart: vi.fn(), onMove: vi.fn(), onBlocked: vi.fn(), onOpen: vi.fn(),
    onGetHelp: vi.fn(), onBreakDown: vi.fn(), onUnblock: vi.fn(), onFollowUp: vi.fn() };
  render(<MemoryRouter><ul><TodayRow item={item} today={TODAY} userName="Sok Dara" {...actions} {...more} /></ul></MemoryRouter>);
  return actions;
}

describe('a Today row on a phone (V86, FR-86-14, FR-86-15)', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('max-width:599.95px'), media: query, onchange: null, addEventListener: vi.fn(), removeEventListener: vi.fn(),
      addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn(),
    }));
  });
  afterEach(() => vi.unstubAllGlobals());

  it('says each thing once in one line of words, without the dream or the code', () => {
    renderRow(blocked, { group: 'focus' });
    expect(screen.getByText('4 days late · High · Blocked · Mentor')).toBeInTheDocument();
    expect(screen.queryByText(/T-004/)).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Run a workshop' })).not.toBeInTheDocument();
    expect(screen.getByText('No budget yet')).toBeInTheDocument();
  });

  it('puts Get help, Break into smaller tasks and Unblock in the sheet instead of buttons under the row', async () => {
    const actions = renderRow(blocked, { group: 'stuck' });
    expect(screen.queryByRole('button', { name: 'Get help' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'More actions for Book the venue' }));
    const sheet = screen.getByRole('list', { name: 'More actions for Book the venue' });
    expect(within(sheet).getAllByRole('button').map((button) => button.textContent))
      .toEqual(['Move to tomorrow', 'Move to next week', 'Move to… pick a date', 'Get help', 'Break into smaller tasks', 'Unblock', 'Open details']);
    await userEvent.click(within(sheet).getByRole('button', { name: 'Unblock' }));
    expect(actions.onUnblock).toHaveBeenCalledWith(blocked);
  });

  it('puts Follow up in the sheet on a Waiting row, and says when to follow up', async () => {
    const waiting: DailyPlanItem = { ...blocked, status: 'WAITING', dueDate: TODAY, overdue: false, owner: 'Sok Dara',
      details: { followUpDate: '2026-12-21', helpers: 0, helpersAsked: 0 } as DailyPlanItem['details'] };
    const actions = renderRow(waiting, { group: 'waiting' });
    expect(screen.getByText(/^Due today · High · Follow up/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Follow up' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'More actions for Book the venue' }));
    await userEvent.click(within(screen.getByRole('list', { name: 'More actions for Book the venue' })).getByRole('button', { name: 'Follow up' }));
    expect(actions.onFollowUp).toHaveBeenCalledWith(waiting);
  });

  it('shows how far an In progress row has got, and a later due date in words', () => {
    renderRow({ ...blocked, status: 'IN_PROGRESS', progressPercent: 40, overdue: false, dueDate: '2026-12-24', details: undefined }, { group: 'inProgress' });
    expect(screen.getByText(/^Due .* · High · 40% done · Mentor$/)).toBeInTheDocument();
  });
});

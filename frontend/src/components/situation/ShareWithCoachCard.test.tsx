import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getSituationShare, shareSituation } from '../../api/situationApi';
import { expectErrorInDialog } from '../../test/dialogErrors';
import { renderPage } from '../../test/render';
import { aCoachSituation } from '../../test/situation';
import type { SituationShare } from '../../types/situation';
import { CoachSituationView } from './CoachSituationView';
import { ShareWithCoachCard } from './ShareWithCoachCard';

vi.mock('../../api/situationApi');

const off: SituationShare = { available: true, coachName: 'Lina', shared: false, sharedOn: null, preview: aCoachSituation() };
const on: SituationShare = { ...off, shared: true, sharedOn: '2024-12-01T09:00:00Z' };

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getSituationShare).mockResolvedValue(off);
});

describe('V134: share my situation with my coach (FR-134-34, FR-134-35)', () => {
  it('is off, shows what the coach will see, and only then turns on', async () => {
    vi.mocked(shareSituation).mockRejectedValueOnce(new Error('Not now.')).mockResolvedValueOnce(on);
    renderPage(<ShareWithCoachCard token="token" />);
    expect(await screen.findByText(/Lina cannot see this page/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'See what Lina will see' }));
    const dialog = within(await screen.findByRole('dialog', { name: 'What Lina will see' }));
    // What was saved a moment ago is in it.
    expect(getSituationShare).toHaveBeenCalledTimes(2);
    expect(dialog.getByText(/Clerk, Market, since/)).toBeInTheDocument();
    expect(dialog.getByText(/never shown/)).toBeInTheDocument();
    expect(shareSituation).not.toHaveBeenCalled();
    await userEvent.click(dialog.getByRole('button', { name: 'Share with Lina' }));
    await expectErrorInDialog('Not now.');
    await userEvent.click(dialog.getByRole('button', { name: 'Share with Lina' }));
    expect(shareSituation).toHaveBeenLastCalledWith('token', true);
    expect(await screen.findByText(/Lina can read your situation .* since/)).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('stops with one press', async () => {
    vi.mocked(getSituationShare).mockResolvedValue(on);
    vi.mocked(shareSituation).mockResolvedValue(off);
    renderPage(<ShareWithCoachCard token="token" />);
    await userEvent.click(await screen.findByRole('button', { name: 'Stop sharing' }));
    expect(shareSituation).toHaveBeenCalledWith('token', false);
    expect(await screen.findByText(/Lina cannot see this page/)).toBeInTheDocument();
  });

  it('is not there without a coach, and can be loaded again', async () => {
    vi.mocked(getSituationShare).mockRejectedValueOnce(new Error('down')).mockResolvedValue({ ...off, available: false, coachName: null });
    renderPage(<ShareWithCoachCard token="token" />);
    await userEvent.click(await screen.findByRole('button', { name: /try again/i }));
    await vi.waitFor(() => expect(screen.queryByText('The sharing with your coach could not be loaded.')).not.toBeInTheDocument());
    expect(screen.queryByRole('region', { name: 'Share with my coach' })).not.toBeInTheDocument();
  });

  it('shows facts, own fields, and strengths and gaps in words', () => {
    const { unmount } = renderPage(<CoachSituationView view={aCoachSituation()} />);
    expect(screen.getByText(/Bachelor · City university/)).toBeInTheDocument();
    expect(screen.getByText('Licence: Yes')).toBeInTheDocument();
    expect(screen.getByText('Children: 2')).toBeInTheDocument();
    const dream = within(screen.getByRole('region', { name: 'Data analyst' }));
    expect(dream.getByText('Have it')).toBeInTheDocument();
    expect(dream.getByText('Top gap')).toBeInTheDocument();
    expect(dream.getByText(/^Next action: Take a course/)).toBeInTheDocument();
    expect(dream.getByText('Next action: Join a club (no date)')).toBeInTheDocument();
    unmount();
    renderPage(<CoachSituationView view={aCoachSituation({ roleTitle: null, organisation: null, roleSince: null, duties: null, tools: null, hoursPerWeek: null, entries: [], fields: [], dreams: [], checkedAt: null })} />);
    expect(screen.getByText('Nothing to show yet.')).toBeInTheDocument();
  });
});

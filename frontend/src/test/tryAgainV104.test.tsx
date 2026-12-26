import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as adminUsersApi from '../api/adminUsersApi';
import * as aiApi from '../api/aiApi';
import * as aiCoachApi from '../api/aiCoachApi';
import * as cohortApi from '../api/cohortApi';
import * as followUpApi from '../api/followUpApi';
import * as rolesApi from '../api/rolesApi';
import * as streamlineApi from '../api/streamlineApi';
import * as twoFactorApi from '../api/twoFactorApi';
import { UserDetailPanel } from '../components/admin/UserDetailPanel';
import { CohortSummaryCard, ParticipantSummaryCard } from '../components/ai/CoachSummaryCards';
import { CoachNextActionsCard } from '../components/coaching/CoachNextActionsCard';
import { CohortRow } from '../components/cohorts/CohortRow';
import { SafetyAlertsCard } from '../components/common/SafetyAlertsCard';
import { CoachStreamlineCard } from '../components/streamline/CoachStreamlineCard';
import { StreamlineResultsCard } from '../components/streamline/StreamlineResultsCard';
import { CohortsPage } from '../pages/CohortsPage';
import { TwoFactorAdminPage } from '../pages/TwoFactorAdminPage';
import { UsersPage } from '../pages/UsersPage';
import type { Cohort } from '../types/vision';
import { renderPage, signedIn } from './render';

vi.mock('../api/adminUsersApi');
vi.mock('../api/aiApi');
vi.mock('../api/aiCoachApi');
vi.mock('../api/cohortApi');
vi.mock('../api/followUpApi');
vi.mock('../api/rolesApi');
vi.mock('../api/streamlineApi');
vi.mock('../api/twoFactorApi');

/** FR-104-40: every error on the coach and admin pages offers "Try again", and it asks once more. */
async function tryAgainAsks(load: unknown) {
  const button = (await screen.findAllByRole('button', { name: 'Try again' }))[0];
  const before = vi.mocked(load as () => void).mock.calls.length;
  await userEvent.click(button);
  await waitFor(() => expect(vi.mocked(load as () => void).mock.calls.length).toBeGreaterThan(before));
}

const down = () => Promise.reject(new Error('Server unavailable'));
const cohort = { id: 1, name: 'Spring', joinCode: 'ABC123', memberCount: 1, archived: false, aiEnabled: true, aiPagesOff: [] } as unknown as Cohort;

describe('Try again on the coach and admin pages', () => {
  beforeEach(() => vi.resetAllMocks());

  it('wellbeing alerts', async () => {
    vi.mocked(aiApi.listAiSafetyAlerts).mockImplementation(down);
    renderPage(<SafetyAlertsCard token="token" />, { role: 'COACH' });
    await tryAgainAsks(aiApi.listAiSafetyAlerts);
  });

  it('next actions', async () => {
    vi.mocked(followUpApi.getCoachNextActions).mockImplementation(down);
    renderPage(<CoachNextActionsCard token="token" participantId={5} />, { role: 'COACH' });
    await tryAgainAsks(followUpApi.getCoachNextActions);
  });

  it('Streamline reviews', async () => {
    vi.mocked(streamlineApi.listParticipantStreamlineReviews).mockImplementation(down);
    renderPage(<CoachStreamlineCard token="token" userId={5} />, { role: 'COACH' });
    await tryAgainAsks(streamlineApi.listParticipantStreamlineReviews);
  });

  it('Streamline results', async () => {
    vi.mocked(streamlineApi.getParticipantStreamlineResults).mockImplementation(down);
    renderPage(<StreamlineResultsCard token="token" participantId={5} />, { role: 'COACH' });
    await tryAgainAsks(streamlineApi.getParticipantStreamlineResults);
  });

  it('the summary of a participant', async () => {
    vi.mocked(aiCoachApi.getParticipantSummary).mockImplementation(down);
    renderPage(<ParticipantSummaryCard token="token" userId={5} aiConsent />, { role: 'COACH' });
    await tryAgainAsks(aiCoachApi.getParticipantSummary);
  });

  it('the summary of a cohort', async () => {
    vi.mocked(aiCoachApi.getCohortSummary).mockImplementation(down);
    renderPage(<CohortSummaryCard token="token" cohortId={1} cohortName="Spring" />, { role: 'COACH' });
    await tryAgainAsks(aiCoachApi.getCohortSummary);
  });

  it('the members of a cohort', async () => {
    vi.mocked(cohortApi.listCohortMembers).mockImplementation(down);
    renderPage(<CohortRow token="token" cohort={cohort} coaches={[]} onChanged={vi.fn()} onReload={vi.fn()} />, { role: 'ADMIN' });
    await userEvent.click(screen.getByRole('button', { name: 'Open Spring' }));
    await tryAgainAsks(cohortApi.listCohortMembers);
  });

  it('Cohorts', async () => {
    vi.mocked(cohortApi.listCohorts).mockImplementation(down);
    renderPage(<CohortsPage />, { role: 'ADMIN' });
    await tryAgainAsks(cohortApi.listCohorts);
  });

  it('Users', async () => {
    vi.mocked(rolesApi.listRoles).mockResolvedValue([]);
    vi.mocked(cohortApi.listCohorts).mockResolvedValue([]);
    vi.mocked(adminUsersApi.listAdminUsers).mockImplementation(down);
    renderPage(<UsersPage />, { role: 'ADMIN' });
    await tryAgainAsks(adminUsersApi.listAdminUsers);
  });

  it('the panel of a person', async () => {
    vi.mocked(adminUsersApi.getAdminUser).mockImplementation(down);
    renderPage(<UserDetailPanel token="token" userId={5} viewer={signedIn('ADMIN').user} roles={[]} cohorts={[]} coaches={[]}
      onChanged={vi.fn()} onClose={vi.fn()} />, { role: 'ADMIN' });
    await tryAgainAsks(adminUsersApi.getAdminUser);
  });

  it('Two-step sign-in', async () => {
    vi.mocked(twoFactorApi.getTwoFactorReport).mockImplementation(down);
    renderPage(<TwoFactorAdminPage />, { role: 'ADMIN' });
    await tryAgainAsks(twoFactorApi.getTwoFactorReport);
  });
});

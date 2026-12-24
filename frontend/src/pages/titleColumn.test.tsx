import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as aiApi from '../api/aiApi';
import * as aiPlanApi from '../api/aiPlanApi';
import * as dreamApi from '../api/dreamApi';
import * as goalApi from '../api/goalApi';
import * as stepApi from '../api/stepApi';
import * as taskApi from '../api/taskApi';
import * as idealPartnerProfileApi from '../api/idealPartnerProfileApi';
import * as obstacleApi from '../api/obstacleApi';
import * as partnerApi from '../api/partnerApi';
import * as streamlineApi from '../api/streamlineApi';
import * as visionAreaApi from '../api/visionAreaApi';
import * as workStyleProfileApi from '../api/workStyleProfileApi';
import { answerEmptyLists } from '../test/apiMocks';
import { aDream, aGoal, aStep, aVisionArea } from '../test/builders';
import { renderPage } from '../test/render';
import type { WorkStyleProfile } from '../types/vision';
import { DreamDetailPage } from './DreamDetailPage';
import { DreamsPage } from './DreamsPage';
import { GoalsPage } from './GoalsPage';
import { StepsPage } from './StepsPage';

vi.mock('../api/aiApi');
vi.mock('../api/aiPlanApi');
vi.mock('../api/dreamApi');
vi.mock('../api/goalApi');
vi.mock('../api/stepApi');
vi.mock('../api/taskApi');
vi.mock('../api/idealPartnerProfileApi');
vi.mock('../api/obstacleApi');
vi.mock('../api/partnerApi');
vi.mock('../api/streamlineApi');
vi.mock('../api/visionAreaApi');
vi.mock('../api/workStyleProfileApi');

const LONG = 'Prepare one complete concept note about community health workers in rural provinces, with a clear research gap';

/** V96 (FR-96-01, -03, -11): the four tables use the one shared rule for a wide title column. */
describe('the title column of dreams, goals and steps', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    answerEmptyLists([
      aiPlanApi, dreamApi, goalApi, idealPartnerProfileApi, obstacleApi, partnerApi, stepApi, streamlineApi, taskApi, visionAreaApi,
    ]);
    vi.mocked(aiApi.getAiStatus).mockResolvedValue({ available: false, reason: 'OFF', consentGiven: false, dailyLimit: 0, messagesLeftToday: 0 });
    vi.mocked(workStyleProfileApi.getWorkStyleProfile).mockResolvedValue({ dominant: null } as WorkStyleProfile);
    vi.mocked(visionAreaApi.listVisionAreas).mockResolvedValue([aVisionArea({ id: 1 })]);
    vi.mocked(dreamApi.listDreams).mockResolvedValue([aDream({ id: 1, visionAreaId: 1, title: `${LONG} (dream)`, current: true })]);
    vi.mocked(goalApi.listGoals).mockResolvedValue([aGoal({ id: 1, dreamId: 1, title: `${LONG} (goal)` })]);
    vi.mocked(stepApi.listSteps).mockResolvedValue([aStep({ id: 1, goalId: 1, title: `${LONG} (step)` })]);
  });

  it.each([
    ['Dreams', <DreamsPage key="dreams" />, '/dreams', 'dream'],
    ['Goals', <GoalsPage key="goals" />, '/goals', 'goal'],
    ['Steps', <StepsPage key="steps" />, '/steps', 'step'],
    ['Vision Map', <DreamDetailPage key="map" />, '/vision-map', 'dream'],
  ])('is marked as wide on %s, with the whole title in it', async (name, page, route, kind) => {
    renderPage(page, { route });
    if (name === 'Vision Map') await userEvent.click(await screen.findByRole('button', { name: 'Table' }));
    const title = await screen.findByText(`${LONG} (${kind})`, { selector: 'td a, td button' });
    const cell = title.closest('td');
    expect(cell).toHaveClass('title-col');
    expect(cell?.closest('.wide-title-table')).toBeInTheDocument();
    expect(cell?.parentElement?.querySelectorAll('.title-col')).toHaveLength(1);
    expect(cell?.parentElement?.querySelector('.date-col')).toBeInTheDocument();
  });

  it('sorts the Vision Map table by target date, with dreams without a date last', async () => {
    vi.mocked(dreamApi.listDreams).mockResolvedValue([
      aDream({ id: 1, code: 'D-001', visionAreaId: 1, title: 'No date yet', targetDate: undefined }),
      aDream({ id: 2, code: 'D-002', visionAreaId: 1, title: 'Later', targetDate: '2028-05-01' }),
      aDream({ id: 3, code: 'D-003', visionAreaId: 1, title: 'Sooner', targetDate: '2027-02-01' }),
    ]);
    renderPage(<DreamDetailPage />, { route: '/vision-map' });
    await userEvent.click(await screen.findByRole('button', { name: 'Table' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Target Date' }));
    const text = (selector: string) => [...document.querySelectorAll(selector)].map((element) => element.textContent);
    expect(text('td.title-col a')).toEqual(['Sooner', 'Later', 'No date yet']);
    expect(text('td.date-col')).toEqual(['2027-02-01', '2028-05-01', '—']);
  });

  it('keeps the chip outside the title', async () => {
    renderPage(<DreamsPage />, { route: '/dreams' });
    const chip = await screen.findByText('Current dream', { selector: 'td *' });
    expect(chip.closest('a')).toBeNull();
    expect(chip.closest('td')).toHaveClass('title-col');
  });
});

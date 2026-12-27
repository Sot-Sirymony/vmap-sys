import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as dreamApi from '../api/dreamApi';
import * as goalApi from '../api/goalApi';
import * as stepApi from '../api/stepApi';
import * as taskApi from '../api/taskApi';
import { aDream, aGoal, aStep, aTask } from '../test/builders';
import { currentLocation, renderPage } from '../test/render';
import { VisionRoadmapPage } from './VisionRoadmapPage';

vi.mock('../api/dreamApi');
vi.mock('../api/goalApi');
vi.mock('../api/stepApi');
vi.mock('../api/taskApi');

function renderRoadmap(route = '/vision-map/roadmap') {
  return renderPage(<VisionRoadmapPage />, { route, path: '/vision-map/roadmap' });
}

const path = (title: string) => screen.findByRole('list', { name: `Roadmap of ${title}` });

describe('VisionRoadmapPage (BRD 128.0.0)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(dreamApi.listDreams).mockResolvedValue([
      aDream({ id: 1, title: 'Own a home' }),
      aDream({ id: 2, title: 'Run a marathon', current: true }),
    ]);
    vi.mocked(goalApi.listGoals).mockResolvedValue([
      aGoal({ id: 1, dreamId: 1, title: 'Save a deposit', status: 'IN_PROGRESS' }),
      aGoal({ id: 2, dreamId: 2, title: 'Build a base', status: 'IN_PROGRESS' }),
    ]);
    vi.mocked(stepApi.listSteps).mockResolvedValue([
      aStep({ id: 1, goalId: 1, sequenceNumber: 1, title: 'Compare loans', status: 'COMPLETED' }),
      aStep({ id: 2, goalId: 1, sequenceNumber: 2, title: 'Open an account', status: 'NOT_STARTED', startsAfterStepId: 1, activePath: 'BACKUP', backupPath: 'Use the old account' }),
    ]);
    vi.mocked(taskApi.listTasks).mockResolvedValue([aTask({ id: 1, stepId: 2, title: 'Call the bank' })]);
  });

  it('shows the current dream first, and the dream of the address when there is one (FR-128-02)', async () => {
    renderRoadmap();
    expect(await path('Run a marathon')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('combobox', { name: 'Dream' }));
    await userEvent.click(screen.getByRole('option', { name: 'Own a home' }));
    expect(await path('Own a home')).toBeInTheDocument();
    expect(currentLocation()).toBe('/vision-map/roadmap?dreamId=1');
  });

  it('draws the goals and steps, with the next step and the notes (FR-128-04 to 10)', async () => {
    renderRoadmap('/vision-map/roadmap?dreamId=1');
    const steps = within(await screen.findByRole('list', { name: 'Steps of Save a deposit' })).getAllByRole('listitem');
    expect(steps).toHaveLength(2);
    expect(steps[0]).not.toHaveTextContent('Next');
    expect(steps[1]).toHaveTextContent('Next');
    expect(steps[1]).toHaveTextContent('Starts after Compare loans');
    expect(steps[1]).toHaveTextContent('Using the backup path: Use the old account');
  });

  it('keeps tasks closed until a step is opened (FR-128-07), and lets a goal be closed', async () => {
    renderRoadmap('/vision-map/roadmap?dreamId=1');
    await path('Own a home');
    expect(screen.queryByRole('button', { name: 'Call the bank' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: '1 task of Open an account' }));
    expect(screen.getByRole('button', { name: 'Call the bank' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: '2 steps of Save a deposit' }));
    expect(screen.queryByRole('list', { name: 'Steps of Save a deposit' })).not.toBeInTheDocument();
  });

  it('opens a record from its box (FR-128-11)', async () => {
    renderRoadmap('/vision-map/roadmap?dreamId=1');
    await userEvent.click(await screen.findByRole('button', { name: 'Compare loans' }));
    await waitFor(() => expect(currentLocation()).toContain('open=1&openKind=step'));
  });

  it('leads to the Vision Map when a dream has no goal (FR-128-13)', async () => {
    vi.mocked(goalApi.listGoals).mockResolvedValue([]);
    renderRoadmap('/vision-map/roadmap?dreamId=1');
    await userEvent.click(await screen.findByRole('button', { name: 'Add goals on the Vision Map' }));
    expect(currentLocation()).toBe('/dreams/1');
  });

  it('asks for a first dream when there is none', async () => {
    vi.mocked(dreamApi.listDreams).mockResolvedValue([]);
    renderRoadmap();
    expect(await screen.findByRole('button', { name: 'Create your first dream' })).toBeInTheDocument();
  });

  it('keeps hidden records out until asked (FR-128-12)', async () => {
    vi.mocked(goalApi.listGoals).mockResolvedValue([aGoal({ id: 1, dreamId: 1, title: 'Save a deposit', hidden: true })]);
    renderRoadmap('/vision-map/roadmap?dreamId=1');
    await path('Own a home');
    expect(screen.queryByRole('button', { name: 'Save a deposit' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Show hidden' }));
    expect(screen.getByRole('button', { name: 'Save a deposit' })).toBeInTheDocument();
  });

  it('says so when reading fails', async () => {
    vi.mocked(dreamApi.listDreams).mockRejectedValue(new Error('No connection'));
    renderRoadmap();
    expect(await screen.findByText('No connection')).toBeInTheDocument();
  });
});

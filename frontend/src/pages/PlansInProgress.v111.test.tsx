import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getAiStatus } from '../api/aiApi';
import { dreamIntake, listPlanDrafts } from '../api/aiPlanApi';
import { createDream, listDreams } from '../api/dreamApi';
import { getSetupChecklist } from '../api/growthApi';
import { listVisionAreas } from '../api/visionAreaApi';
import { currentLocation, renderPage } from '../test/render';
import type { AiStatus, Dream, PlanDraftSummary, VisionArea } from '../types/vision';
import { BuildMyPlanPage } from './BuildMyPlanPage';
import { DreamCoachStartPage } from './DreamCoachStartPage';

vi.mock('../api/aiApi', () => ({ getAiStatus: vi.fn() }));
vi.mock('../api/aiPlanApi', () => ({ listPlanDrafts: vi.fn(), dreamIntake: vi.fn(), suggestVisionStatement: vi.fn(), ratePlanAnswer: vi.fn() }));
vi.mock('../api/dreamApi', () => ({ listDreams: vi.fn(), createDream: vi.fn() }));
vi.mock('../api/growthApi', () => ({ getSetupChecklist: vi.fn() }));
vi.mock('../api/visionAreaApi', () => ({ listVisionAreas: vi.fn(), createVisionArea: vi.fn(), updateVisionArea: vi.fn() }));
vi.mock('../components/coaching/QuickCheckCard', () => ({ QuickCheckCard: () => null }));

const draft = (dreamId: number, dreamTitle: string, more: Partial<PlanDraftSummary> = {}): PlanDraftSummary =>
  ({ dreamId, dreamTitle, currentDream: false, stage: 'STEPS', newItems: 4, updatedAt: '2027-01-04T10:00:00Z', expiresAt: '2099-01-04T10:00:00Z', ...more });

beforeEach(() => {
  vi.clearAllMocks();
  sessionStorage.clear();
  vi.mocked(getSetupChecklist).mockResolvedValue({ done: 1, items: [{ key: 'dream', done: true, link: '/dreams' }] } as never);
  vi.mocked(listDreams).mockResolvedValue([{ id: 1, title: 'Open a shop', current: true, archived: false } as Dream]);
});

describe('Plans in progress on Build my plan (V111, FR-111-24, FR-111-25)', () => {
  it('lists each unfinished plan with where it stands, and Continue opens it', async () => {
    vi.mocked(listPlanDrafts).mockResolvedValue([
      draft(1, 'Open a shop', { currentDream: true, stage: 'DATES' }), draft(2, 'Learn to swim', { newItems: 1 }),
    ]);
    renderPage(<BuildMyPlanPage />);
    expect(await screen.findByRole('heading', { name: 'Plans in progress' })).toBeInTheDocument();
    expect(screen.getByText(/^When · 4 new items · Last changed/)).toBeInTheDocument();
    expect(screen.getByText(/^Steps · 1 new item · Last changed/)).toBeInTheDocument();
    // The current dream's plan is in the list, so there is no second button to it.
    expect(screen.queryByRole('button', { name: 'Open the plan builder' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Continue: Learn to swim' }));
    expect(currentLocation()).toBe('/dreams/2/build');
  });

  it('works as before without drafts, also when they cannot be read', async () => {
    vi.mocked(listPlanDrafts).mockRejectedValue(new Error('old server'));
    renderPage(<BuildMyPlanPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Open the plan builder' }));
    expect(screen.queryByRole('heading', { name: 'Plans in progress' })).not.toBeInTheDocument();
    expect(currentLocation()).toBe('/dreams/1/build');
  });
});

describe('The Dream Coach keeps what was written (V111, FR-111-26)', () => {
  const ready: AiStatus = { available: true, reason: 'OK', consentGiven: true, dailyLimit: 10, messagesLeftToday: 10 };
  const career = { id: 3, name: 'Career', visionStatement: 'Good work', priority: 'HIGH', status: 'ACTIVE', archived: false } as unknown as VisionArea;

  beforeEach(() => {
    vi.mocked(getAiStatus).mockResolvedValue(ready);
    vi.mocked(listVisionAreas).mockResolvedValue([career]);
  });

  it('offers the words, the answers and the open question back, and clears them once saved', async () => {
    vi.mocked(dreamIntake)
      .mockResolvedValueOnce({ done: false, question: 'Why does it matter?', field: 'WHY', requestId: 1 } as never)
      .mockResolvedValueOnce({ done: false, question: 'What will success look like?', field: 'SUCCESS', requestId: 2 } as never);
    const first = renderPage(<DreamCoachStartPage />, { route: '/plan/new?areaId=3' });
    await userEvent.click(await screen.findByRole('button', { name: 'Next' }));
    await userEvent.type(screen.getByRole('textbox', { name: /Your dream, in your own words/ }), 'Open a small shop');
    await userEvent.click(screen.getByRole('button', { name: 'Help me make it clear' }));
    await userEvent.type(await screen.findByRole('textbox', { name: 'Your answer' }), 'For my family');
    await userEvent.click(screen.getByRole('button', { name: 'Answer' }));
    await userEvent.type(await screen.findByRole('textbox', { name: 'Your answer' }), 'Ten customers');
    first.unmount();

    renderPage(<DreamCoachStartPage />, { route: '/plan/new' });
    await userEvent.click(await screen.findByRole('button', { name: 'Restore what you typed' }));
    expect(screen.getByRole('textbox', { name: /Your dream, in your own words/ })).toHaveValue('Open a small shop');
    expect(screen.getByText('For my family')).toBeInTheDocument();
    expect(screen.getAllByText('What will success look like?')[0]).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Your answer' })).toHaveValue('Ten customers');

    vi.mocked(dreamIntake).mockResolvedValueOnce({ done: true, title: 'Open a small shop', requestId: 3 } as never);
    vi.mocked(createDream).mockResolvedValue({ id: 9 } as Dream);
    await userEvent.click(screen.getByRole('button', { name: 'Skip the questions' }));
    await userEvent.click(await screen.findByRole('button', { name: 'This is right, save it and plan' }));
    await waitFor(() => expect(currentLocation()).toBe('/dreams/9/build'));
    expect(sessionStorage).toHaveLength(0);
  });

  it('keeps nothing while nothing was written, and Discard forgets it', async () => {
    const first = renderPage(<DreamCoachStartPage />, { route: '/plan/new?areaId=3' });
    await userEvent.click(await screen.findByRole('button', { name: 'Next' }));
    expect(sessionStorage).toHaveLength(0);
    await userEvent.type(screen.getByRole('textbox', { name: /Your dream, in your own words/ }), 'Swim');
    first.unmount();
    renderPage(<DreamCoachStartPage />, { route: '/plan/new' });
    await userEvent.click(await screen.findByRole('button', { name: 'Discard' }));
    expect(screen.queryByTestId('draft-restore')).not.toBeInTheDocument();
    expect(sessionStorage).toHaveLength(0);
  });

  it('with AI off since then, the words become the title of the plain fields', async () => {
    const first = renderPage(<DreamCoachStartPage />, { route: '/plan/new?areaId=3' });
    await userEvent.click(await screen.findByRole('button', { name: 'Next' }));
    await userEvent.type(screen.getByRole('textbox', { name: /Your dream, in your own words/ }), 'Swim');
    first.unmount();
    vi.mocked(getAiStatus).mockResolvedValue({ ...ready, available: false });
    renderPage(<DreamCoachStartPage />, { route: '/plan/new' });
    await screen.findByRole('button', { name: 'Restore what you typed' });
    await waitFor(() => expect(getAiStatus).toHaveBeenCalledTimes(2));
    await userEvent.click(screen.getByRole('button', { name: 'Restore what you typed' }));
    expect(screen.getByRole('textbox', { name: 'Dream' })).toHaveValue('Swim');
  });
});

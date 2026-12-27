import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { keepPlanDraft, listPlanDrafts } from '../api/aiPlanApi';
import { listDreams } from '../api/dreamApi';
import { getSetupChecklist } from '../api/growthApi';
import { shortDate } from '../i18n/formatDate';
import { aDream } from '../test/builders';
import { currentLocation, renderPage } from '../test/render';
import type { PlanDraftSummary } from '../types/vision';
import { BuildMyPlanPage, draftsInOrder } from './BuildMyPlanPage';

vi.mock('../api/growthApi');
vi.mock('../api/dreamApi');
vi.mock('../api/aiPlanApi', () => ({ listPlanDrafts: vi.fn(), keepPlanDraft: vi.fn() }));
vi.mock('../api/chainAssessmentApi', () => ({ getChainAssessments: vi.fn().mockResolvedValue({ assessments: [], improvementPercent: null, retakeSuggested: false }) }));

const inDays = (days: number) => new Date(Date.now() + days * 24 * 3600 * 1000).toISOString();
const aDraft = (dreamId: number, changed = -1, ends = 89): PlanDraftSummary =>
  ({ dreamId, dreamTitle: `Dream ${dreamId}`, stage: 'STEPS', updatedAt: inDays(changed), expiresAt: inDays(ends) });
const setup = (done: number) => ({ done, items: [
  { key: 'dream', done: done > 0, link: '/dreams' },
  { key: 'steps', done: done > 1, link: '/plan/start?stage=STEPS' },
] });

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getSetupChecklist).mockResolvedValue(setup(1));
  vi.mocked(listDreams).mockResolvedValue([1, 2, 3, 4, 5].map((id) => aDream({ id, title: `Dream ${id}`, current: id === 3 })));
  vi.mocked(listPlanDrafts).mockResolvedValue([]);
});

describe('V113: plans in progress on Build my plan (FR-113-02 to FR-113-06)', () => {
  it('shows no list without drafts, and the builder is the one solid button', async () => {
    renderPage(<BuildMyPlanPage />);
    const open = await screen.findByRole('button', { name: 'Open the plan builder' });
    expect(open).toHaveClass('MuiButton-contained');
    expect(screen.queryByText('Plans in progress')).not.toBeInTheDocument();
  });

  it('shows one draft with its stage, its dates and Continue', async () => {
    const draft = aDraft(1);
    vi.mocked(listPlanDrafts).mockResolvedValue([draft]);
    renderPage(<BuildMyPlanPage />);
    const row = await screen.findByTestId('plan-in-progress');
    expect(row).toHaveTextContent(`Stage: Steps · Last changed ${shortDate(draft.updatedAt)}`);
    expect(row).toHaveTextContent(`Kept until ${shortDate(draft.expiresAt)}`);
    expect(within(row).queryByRole('button', { name: /Keep it/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open the plan builder' })).toHaveClass('MuiButton-outlined');
    await userEvent.click(within(row).getByRole('button', { name: 'Continue the plan for Dream 1' }));
    expect(currentLocation()).toBe('/dreams/1/build');
  });

  it('shows five drafts, the current dream first and then the newest, with one solid button', async () => {
    vi.mocked(listPlanDrafts).mockResolvedValue([aDraft(1, -5), aDraft(2, -1), aDraft(3, -9), aDraft(4, -2), aDraft(5, -7)]);
    renderPage(<BuildMyPlanPage />);
    const rows = await screen.findAllByTestId('plan-in-progress');
    expect(rows.map((row) => row.textContent?.slice(0, 7))).toEqual(['Dream 3', 'Dream 2', 'Dream 4', 'Dream 1', 'Dream 5']);
    expect(document.querySelectorAll('.MuiButton-contained')).toHaveLength(1);
  });

  it('leaves out drafts of dreams that are archived or gone', () => {
    const order = draftsInOrder([aDraft(1), aDraft(2), aDraft(9)], [aDream({ id: 1 }), aDream({ id: 2, archived: true })]);
    expect(order.map((draft) => draft.dreamId)).toEqual([1]);
  });

  it('says in the last 14 days when a draft goes, and Keep it gives it a new day', async () => {
    const draft = aDraft(1, -80, 10);
    vi.mocked(listPlanDrafts).mockResolvedValue([draft]);
    const later = inDays(90);
    vi.mocked(keepPlanDraft).mockRejectedValueOnce(new Error('Offline')).mockResolvedValueOnce({ ...draft, expiresAt: later, content: { goals: [] } });
    renderPage(<BuildMyPlanPage />);
    const row = await screen.findByTestId('plan-in-progress');
    expect(row).toHaveTextContent(`Will be deleted on ${shortDate(draft.expiresAt)}`);

    await userEvent.click(within(row).getByRole('button', { name: 'Keep it: Dream 1' }));
    expect(await within(row).findByText('Offline')).toBeInTheDocument();
    await userEvent.click(within(row).getByRole('button', { name: 'Keep it: Dream 1' }));
    expect(await screen.findByText(`"Dream 1" is kept until ${shortDate(later)}.`)).toBeInTheDocument();
    expect(row).toHaveTextContent(`Kept until ${shortDate(later)}`);
    expect(within(row).queryByRole('button', { name: /Keep it/ })).not.toBeInTheDocument();
    expect(within(row).getByRole('button', { name: 'Continue the plan for Dream 1' })).toHaveFocus();
  });

  it('says when the drafts could not be read, keeps the page, and reads them again', async () => {
    vi.mocked(listPlanDrafts).mockRejectedValueOnce(new Error('Down')).mockResolvedValueOnce([aDraft(1)]);
    renderPage(<BuildMyPlanPage />);
    expect(await screen.findByText('Your plans in progress could not be loaded.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open the plan builder' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByTestId('plan-in-progress')).toBeInTheDocument();
  });

  it('plans any dream, not only the current one', async () => {
    renderPage(<BuildMyPlanPage />);
    const picker = await screen.findByRole('combobox', { name: 'Dream to plan' });
    expect(picker).toHaveTextContent('Dream 3 (current dream)');
    await userEvent.click(picker);
    await userEvent.click(await screen.findByRole('option', { name: 'Dream 5' }));
    await userEvent.click(screen.getByRole('button', { name: 'Open the plan builder' }));
    expect(currentLocation()).toBe('/dreams/5/build');
  });

  it('folds the finished setup into one line below the builder', async () => {
    vi.mocked(getSetupChecklist).mockResolvedValue(setup(2));
    renderPage(<BuildMyPlanPage />);
    const line = await screen.findByRole('button', { name: /Guided setup: 2 of 2 done/ });
    expect(line).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('button', { name: 'Open the plan builder' }).compareDocumentPosition(line)
      & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await userEvent.click(line);
    expect(await screen.findByRole('link', { name: 'Add steps to those goals' })).toHaveAttribute('href', '/plan/start?stage=STEPS');
  });
});

import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getAiStatus } from '../../api/aiApi';
import { getChainAssessments } from '../../api/chainAssessmentApi';
import { completeModuleActionStep, getWhereIAm } from '../../api/growthApi';
import { completeModule, getModule, listModules } from '../../api/moduleApi';
import { ModuleDetailPage } from '../../pages/ModuleDetailPage';
import { ModulesPage } from '../../pages/ModulesPage';
import { currentLocation, renderPage } from '../../test/render';
import type { LearningModuleDetail, LearningModuleSummary } from '../../types/vision';
import { endLessonVisit, lessonVisit, startLessonVisit } from '../../utils/lessonVisit';
import { WHEN_TO_USE } from '../growth/WhenToUse';
import { LessonBarSlot } from './LessonBarSlot';

/** V107 phase 5 (docs/BRD Sprint 2/BRD_VMS_v107.md): FR-107-28 to FR-107-35. */
vi.mock('../../api/aiApi', () => ({ getAiStatus: vi.fn() }));
vi.mock('../../api/chainAssessmentApi');
vi.mock('../../api/growthApi', () => ({ getWhereIAm: vi.fn(), completeModuleActionStep: vi.fn() }));
vi.mock('../../api/moduleApi', () => ({ listModules: vi.fn(), getModule: vi.fn(), completeModule: vi.fn() }));

const lesson = (number: number, more: Partial<LearningModuleSummary> = {}): LearningModuleSummary =>
  ({ number, position: number, stage: 'BREAK_CHAINS', title: `Lesson ${number}`, summary: 'Short', status: 'LOCKED', ...more });
const detail = (more: Partial<LearningModuleDetail> = {}): LearningModuleDetail => ({ ...lesson(2, { status: 'AVAILABLE' }), guidance: 'Idea',
  exerciseInstructions: 'Do it', actionStep: 'Tell one person.', linkPath: null, fields: [], rows: [], requirementMessage: null, ...more });
const nothing = { nextLesson: null, weekAction: null, setbacksWithoutNextTry: 0, changesNotMade: 0, readyAgain: null };
const form = { fields: [{ key: 'belief', label: 'Limiting belief', type: 'text' as const }] };

beforeEach(() => {
  vi.clearAllMocks();
  sessionStorage.clear();
  vi.mocked(getAiStatus).mockRejectedValue(new Error('off'));
  vi.mocked(listModules).mockResolvedValue([lesson(2, { status: 'AVAILABLE' }), lesson(3)]);
  vi.mocked(getWhereIAm).mockResolvedValue(nothing);
  vi.mocked(getChainAssessments).mockResolvedValue({ assessments: [{ id: 1 }] } as never);
});

const list = () => renderPage(<ModulesPage />, { path: '/modules', route: '/modules' });
const page = () => renderPage(<ModuleDetailPage />, { path: '/modules/:moduleNumber', route: '/modules/2' });

describe('Where I am (FR-107-28, FR-107-29)', () => {
  it('has four lines at most, each with one way on, and one solid button', async () => {
    vi.mocked(getWhereIAm).mockResolvedValue({ nextLesson: { number: 2, title: 'Write Your Plan' }, weekAction: { text: 'Ask one question', done: false },
      setbacksWithoutNextTry: 1, changesNotMade: 2, readyAgain: { check: 'FULL', since: '2026-12-03' } });
    list();
    const card = await screen.findByRole('region', { name: 'Where I am' });
    expect(within(card).getAllByTestId('where-line')).toHaveLength(4);
    expect(within(card).getByText('Ask one question · Not done')).toBeInTheDocument();
    expect(within(card).getByRole('link', { name: 'Chain Plans' })).toHaveAttribute('href', '/chain-plans');
    expect(within(card).getByRole('link', { name: '1 setback without a next try' })).toHaveAttribute('href', '/setbacks?status=OPEN');
    expect(within(card).getByRole('link', { name: '2 changes not made yet' })).toHaveAttribute('href', '/criticism-log?change=open');
    expect(within(card).getByRole('link', { name: /^Full check, since/ })).toHaveAttribute('href', '/assessment');
    expect(screen.queryByRole('button', { name: 'Which module should I do next?' })).not.toBeInTheDocument();
    expect(document.querySelectorAll('.MuiButton-contained')).toHaveLength(1);
    await userEvent.click(within(card).getByRole('button', { name: 'Open: Write Your Plan' }));
    expect(currentLocation()).toBe('/modules/2');
  });

  it('leaves out lines without content', async () => {
    vi.mocked(getWhereIAm).mockResolvedValue({ ...nothing, setbacksWithoutNextTry: 2, changesNotMade: 1, readyAgain: { check: 'PROFILE', since: '2026-12-03' } });
    list();
    const card = await screen.findByRole('region', { name: 'Where I am' });
    expect(within(card).getAllByTestId('where-line')).toHaveLength(2);
    expect(within(card).getByRole('link', { name: '2 setbacks without a next try' })).toBeInTheDocument();
    expect(within(card).getByRole('link', { name: '1 change not made yet' })).toBeInTheDocument();
    expect(within(card).getByRole('link', { name: /^Profile Assessment, since/ })).toHaveAttribute('href', '/profile-assessment');
  });

  it('leaves the lessons working when it fails, and can be tried again (NFR-107-04)', async () => {
    vi.mocked(getWhereIAm).mockRejectedValueOnce(new Error('down'));
    list();
    expect(await screen.findByText('Where you are could not be loaded. The lessons below still work.')).toBeInTheDocument();
    expect(await screen.findByText(/Lesson 2/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(screen.queryByText(/could not be loaded/)).not.toBeInTheDocument());
  });
});

describe('Lessons (FR-107-30 to FR-107-34)', () => {
  it('finishes a lesson the plan already shows with one press in the list', async () => {
    vi.mocked(listModules).mockResolvedValue([lesson(2, { status: 'AVAILABLE', planShowsIt: true }), lesson(3)]);
    vi.mocked(completeModule).mockRejectedValueOnce(new Error('Log at least one fear first.')).mockResolvedValue(detail({ status: 'COMPLETED' }));
    list();
    expect(await screen.findByText('Your plan already shows this')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Finish this lesson' }));
    expect(await screen.findByText('Log at least one fear first.')).toBeInTheDocument();
    vi.mocked(listModules).mockResolvedValue([lesson(2, { status: 'COMPLETED' }), lesson(3, { status: 'AVAILABLE' })]);
    await userEvent.click(screen.getByRole('button', { name: 'Finish this lesson' }));
    await waitFor(() => expect(screen.queryByText('Your plan already shows this')).not.toBeInTheDocument());
    expect(completeModule).toHaveBeenLastCalledWith('token', 2, [], 'en');
    expect(getWhereIAm).toHaveBeenCalledTimes(2);
  });

  it('says one of two finishes it, with the exercise as the solid button and a growing field', async () => {
    vi.mocked(getModule).mockResolvedValue(detail(form));
    page();
    expect(await screen.findByText('Do one of these to finish: the action step or the exercise.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save exercise' })).toHaveClass('MuiButton-contained');
    expect(screen.getByRole('button', { name: 'I did this action step' })).toHaveClass('MuiButton-outlined');
    expect(screen.getByLabelText('Limiting belief').tagName).toBe('TEXTAREA');
  });

  it('leads from a finished exercise to the next lesson with one press (AC-107-10)', async () => {
    vi.mocked(getModule).mockResolvedValue(detail(form));
    vi.mocked(completeModule).mockResolvedValue(detail({ ...form, status: 'COMPLETED' }));
    vi.mocked(listModules).mockResolvedValue([lesson(2, { status: 'COMPLETED' }), lesson(3, { status: 'AVAILABLE', title: 'Write Your Plan' })]);
    page();
    await userEvent.type(await screen.findByLabelText('Limiting belief'), 'Too late');
    await userEvent.click(screen.getByRole('button', { name: 'Save exercise' }));
    const next = await screen.findByRole('button', { name: 'Next lesson: Write Your Plan' });
    expect(next).toHaveClass('MuiButton-contained');
    expect(screen.getByRole('button', { name: 'Back to all lessons' })).toBeInTheDocument();
    await userEvent.click(next);
    expect(currentLocation()).toBe('/modules/3');
  });

  it('shows the way on at the action step when that finished it', async () => {
    vi.mocked(getModule).mockResolvedValue(detail(form));
    vi.mocked(completeModuleActionStep).mockResolvedValue(detail({ ...form, status: 'COMPLETED', actionDoneAt: '2026-12-16T09:00:00' }));
    vi.mocked(listModules).mockRejectedValue(new Error('down'));
    page();
    await userEvent.click(await screen.findByRole('button', { name: 'I did this action step' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findAllByTestId('lesson-finished')).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: 'Back to all lessons' }));
    expect(currentLocation()).toBe('/modules');
  });

  it('has one button for a lesson done elsewhere, and finishes it when the plan shows it', async () => {
    vi.mocked(getModule).mockResolvedValue(detail({ linkPath: '/journal', requirementMessage: 'Log at least one fear first.' }));
    const first = page();
    await userEvent.click(await screen.findByRole('button', { name: 'Open Journal' }));
    expect(currentLocation()).toBe('/journal');
    expect(lessonVisit(1)).toEqual({ number: 2, title: 'Lesson 2' });
    first.unmount();

    vi.mocked(getModule).mockResolvedValue(detail({ linkPath: '/journal' }));
    vi.mocked(completeModule).mockResolvedValue(detail({ linkPath: '/journal', status: 'COMPLETED' }));
    page();
    await userEvent.click(await screen.findByRole('button', { name: 'Finish this lesson' }));
    expect(await screen.findByTestId('lesson-finished')).toBeInTheDocument();
    expect(completeModule).toHaveBeenCalledWith('token', 2, [], 'en');
    expect(lessonVisit(1)).toBeNull();
  });
});

describe('The bar on the other page (FR-107-32)', () => {
  const bar = (route = '/journal') => renderPage(<LessonBarSlot />, { path: '*', route });

  it('says what to do, turns to Done once the plan shows it, and leads back', async () => {
    startLessonVisit(1, { number: 2, title: 'Test Your Fears' });
    vi.mocked(getModule).mockResolvedValue(detail({ requirementMessage: 'Log at least one fear first.' }));
    bar();
    expect(await screen.findByText('Lesson: Test Your Fears. Log one fear in your Journal and plan the smallest safe test.')).toBeInTheDocument();
    vi.mocked(getModule).mockResolvedValue(detail());
    act(() => { window.dispatchEvent(new Event('vms:written')); });
    expect(await screen.findByText('Lesson: Test Your Fears. Done: your plan shows it.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Back to the lesson' }));
    expect(currentLocation()).toBe('/modules/2');
    expect(screen.queryByTestId('lesson-bar')).not.toBeInTheDocument();
  });

  it('can be closed, still leads back when the lesson cannot be read, and is absent without a lesson', async () => {
    startLessonVisit(1, { number: 2, title: 'Test Your Fears' });
    vi.mocked(getModule).mockRejectedValue(new Error('down'));
    const { unmount } = bar();
    expect(await screen.findByRole('button', { name: 'Back to the lesson' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByTestId('lesson-bar')).not.toBeInTheDocument();
    expect(lessonVisit(1)).toBeNull();
    unmount();
    endLessonVisit(1);
    bar();
    expect(screen.queryByTestId('lesson-bar')).not.toBeInTheDocument();
  });
});

describe('When do I use this? (FR-107-35)', () => {
  it('is closed at first and has three sentences at most on every page', async () => {
    Object.values(WHEN_TO_USE).forEach((text) => expect(text.split(/[.?] /).length, text).toBeLessThanOrEqual(3));
    list();
    const line = await screen.findByRole('button', { name: 'When do I use this?' });
    expect(line).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(line);
    expect(screen.getByText(WHEN_TO_USE.modules)).toBeInTheDocument();
  });
});

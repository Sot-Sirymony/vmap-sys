import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as dreamApi from '../api/dreamApi';
import * as growthApi from '../api/growthApi';
import * as visionAreaApi from '../api/visionAreaApi';
import { aDream, aVisionArea } from '../test/builders';
import { currentLocation, renderPage } from '../test/render';
import type { ChainPlan, PassionCheck, ProfileAssessment, Verse } from '../types/growth';
import { PROFILE_STATEMENTS } from '../utils/growthContent';
import { getChainAssessments } from '../api/chainAssessmentApi';
import { BuildMyPlanPage } from './BuildMyPlanPage';
import { ChainPlansPage } from './ChainPlansPage';
import { PassionCheckPage } from './PassionCheckPage';
import { ProfileAssessmentPage } from './ProfileAssessmentPage';
import { VersesPage } from './VersesPage';

vi.mock('../api/growthApi');
vi.mock('../api/visionAreaApi');
vi.mock('../api/dreamApi');
vi.mock('../api/aiPlanApi', () => ({ listPlanDrafts: vi.fn().mockResolvedValue([]), keepPlanDraft: vi.fn() }));
vi.mock('../api/chainAssessmentApi', () => ({ getChainAssessments: vi.fn().mockResolvedValue({ assessments: [], improvementPercent: null, retakeSuggested: false }) }));

function aVerse(overrides: Partial<Verse> = {}): Verse {
  return {
    id: 1, reference: 'Proverbs 3:5', ownWords: 'Trust, and do not lean on my own guess', visionAreaId: 1, visionAreaName: 'Career',
    whyMatters: 'I plan too much alone', ofTheDay: true, verseDate: '2026-12-03', ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(visionAreaApi.listVisionAreas).mockResolvedValue([aVisionArea()]);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('VersesPage (GS-FR-09, GS-FR-10)', () => {
  it('lists saved verses with their life area and why they matter', async () => {
    vi.mocked(growthApi.listVerses).mockResolvedValue([aVerse()]);
    renderPage(<VersesPage />);
    expect(await screen.findByText('Proverbs 3:5')).toBeInTheDocument();
    expect(screen.getByText('Verse of the day')).toBeInTheDocument();
    expect(screen.getByText('Career')).toBeInTheDocument();
    expect(screen.getByText(/I plan too much alone/)).toBeInTheDocument();
  });

  it('searches by words and shows an empty search message', async () => {
    vi.mocked(growthApi.listVerses).mockResolvedValue([]);
    renderPage(<VersesPage />);
    expect(await screen.findByText('No verses yet. Save one from the Daily Log.')).toBeInTheDocument();
    await userEvent.type(screen.getByRole('textbox', { name: 'Search' }), 'trust');
    expect(await screen.findByText('No verse matches this search.')).toBeInTheDocument();
    await waitFor(() => expect(growthApi.listVerses).toHaveBeenLastCalledWith('token', 'trust', undefined, false));
  });

  it('adds a library verse that is not the verse of the day', async () => {
    vi.mocked(growthApi.listVerses).mockResolvedValue([]);
    vi.mocked(growthApi.createVerse).mockResolvedValue(aVerse({ ofTheDay: false }));
    renderPage(<VersesPage />);
    await screen.findByText('No verses yet. Save one from the Daily Log.');
    await userEvent.click(screen.getByRole('button', { name: 'Add a verse' }));
    const save = screen.getByRole('button', { name: 'Save' });
    expect(save).toBeDisabled();
    await userEvent.type(screen.getByRole('textbox', { name: 'Reference' }), 'Proverbs 4:23');
    await userEvent.type(screen.getByRole('textbox', { name: 'In my own words' }), 'Guard what I think about');
    await userEvent.click(save);
    expect(growthApi.createVerse).toHaveBeenCalledWith('token', {
      reference: 'Proverbs 4:23', ownWords: 'Guard what I think about', visionAreaId: null, whyMatters: null, ofTheDay: false,
    });
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument());
  });

  it('changes a verse, shows a save error, and archives without a question first', async () => {
    vi.mocked(growthApi.listVerses).mockResolvedValue([aVerse()]);
    vi.mocked(growthApi.updateVerse).mockRejectedValueOnce(new Error('Reference is too long'));
    vi.mocked(growthApi.archiveVerse).mockResolvedValue(undefined as never);
    renderPage(<VersesPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Edit' }));
    expect(screen.getByRole('textbox', { name: 'Reference' })).toHaveValue('Proverbs 3:5');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('This verse could not be saved. Reference is too long')).toBeInTheDocument();
    expect(growthApi.updateVerse).toHaveBeenCalledWith('token', 1, expect.objectContaining({ visionAreaId: 1, whyMatters: 'I plan too much alone' }));
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await userEvent.click(screen.getByRole('button', { name: 'Archive' }));
    expect(growthApi.archiveVerse).toHaveBeenCalledWith('token', 1);
  });

  it('shows a load error with a retry', async () => {
    vi.mocked(growthApi.listVerses).mockRejectedValueOnce(new Error('Server down')).mockResolvedValue([]);
    renderPage(<VersesPage />);
    expect(await screen.findByText('Server down')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /retry|try again/i }));
    expect(await screen.findByText('No verses yet. Save one from the Daily Log.')).toBeInTheDocument();
  });
});

describe('PassionCheckPage (GS-FR-27, BR-15)', () => {
  const base: PassionCheck = {
    weekStart: '2026-12-14', thisWeek: null, history: [], revisitPrompt: false,
    currentDreamId: 7, currentDreamTitle: 'Open a clinic', currentDreamWhy: 'My village has none',
  };

  it('scores this week and saves it', async () => {
    vi.mocked(growthApi.getPassionCheck).mockResolvedValue(base);
    vi.mocked(growthApi.savePassionCheck).mockResolvedValue({
      ...base, thisWeek: { id: 3, weekStart: '2026-12-14', energy: 4, whyMatters: 'Still mine' },
    });
    renderPage(<PassionCheckPage />);
    expect(await screen.findByText('Open a clinic')).toBeInTheDocument();
    expect(screen.getByText(/My village has none/)).toBeInTheDocument();
    const save = screen.getByRole('button', { name: 'Save this week' });
    expect(save).toBeDisabled();
    await userEvent.click(within(screen.getByRole('group', { name: 'Energy from this dream' })).getByRole('button', { name: '4' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Why it still matters (or not)' }), ' Still mine ');
    await userEvent.click(save);
    expect(growthApi.savePassionCheck).toHaveBeenCalledWith('token', 4, 'Still mine');
    expect(await screen.findByText('Saved.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Update this week' })).toBeInTheDocument();
  });

  it('suggests revisiting after two low weeks and lists earlier weeks', async () => {
    vi.mocked(growthApi.getPassionCheck).mockResolvedValue({
      ...base, revisitPrompt: true,
      thisWeek: { id: 3, weekStart: '2026-12-14', energy: 1, whyMatters: null },
      history: [{ id: 2, weekStart: '2026-12-07', energy: 2, whyMatters: 'Tired' }],
    });
    vi.mocked(growthApi.savePassionCheck).mockRejectedValue(new Error('Energy must be 1 to 5'));
    renderPage(<PassionCheckPage />);
    expect(await screen.findByText(/low two weeks in a row/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open the dream' })).toHaveAttribute('href', '/dreams/7');
    expect(screen.getByText('Week of 2026-12-07: energy 2 of 5 · Tired')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Update this week' }));
    expect(await screen.findByText('This check could not be saved. Energy must be 1 to 5')).toBeInTheDocument();
  });

  it('asks for a current dream first', async () => {
    vi.mocked(growthApi.getPassionCheck).mockResolvedValue({ ...base, currentDreamId: null, currentDreamTitle: null });
    renderPage(<PassionCheckPage />);
    expect(await screen.findByText('Choose a current dream first.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to Dreams' })).toHaveAttribute('href', '/dreams');
  });

  it('shows a load error', async () => {
    vi.mocked(growthApi.getPassionCheck).mockRejectedValue(new Error('No connection'));
    renderPage(<PassionCheckPage />);
    expect(await screen.findByText('No connection')).toBeInTheDocument();
  });
});

describe('BuildMyPlanPage (GS-FR-02)', () => {
  it('lists the setup in order and opens the plan builder for the current dream', async () => {
    vi.mocked(growthApi.getSetupChecklist).mockResolvedValue({
      done: 1,
      items: [
        { key: 'profileAssessment', done: true, link: '/profile-assessment' },
        { key: 'chainFullCheck', done: false, link: '/assessment' },
        { key: 'somethingNew', done: false, link: '/new' },
      ],
    });
    vi.mocked(dreamApi.listDreams).mockResolvedValue([aDream({ id: 4, title: 'Old', current: false }), aDream({ id: 9, title: 'Clinic', current: true })]);
    renderPage(<BuildMyPlanPage />);
    expect(await screen.findByText('Guided setup: 1 of 3 done')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Take the profile assessment' })).toHaveAttribute('href', '/profile-assessment');
    expect(screen.getByRole('link', { name: 'somethingNew' })).toHaveAttribute('href', '/new');
    expect(screen.getByLabelText('Done')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Dream to plan' })).toHaveTextContent('Clinic (current dream)');
    await userEvent.click(screen.getByRole('button', { name: 'Open the plan builder' }));
    expect(currentLocation()).toBe('/dreams/9/build');
  });

  it('starts with the first dream, and offers the quick check only after it (V99 FR-99-16, FR-99-19)', async () => {
    vi.mocked(growthApi.getSetupChecklist).mockResolvedValue({ done: 0, items: [{ key: 'profileAssessment', done: false, link: '/profile-assessment' }] });
    vi.mocked(dreamApi.listDreams).mockResolvedValueOnce([]);
    const first = renderPage(<BuildMyPlanPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Start my first dream' }));
    expect(currentLocation()).toBe('/plan/new');
    expect(screen.queryByRole('link', { name: 'Take the profile assessment' })).not.toBeInTheDocument();
    expect(getChainAssessments).not.toHaveBeenCalled();
    first.unmount();

    vi.mocked(dreamApi.listDreams).mockResolvedValueOnce([aDream({ current: true })]);
    renderPage(<BuildMyPlanPage />);
    expect(await screen.findByRole('button', { name: 'Take the 2-minute check' })).toHaveClass('MuiButton-outlined');
    expect(screen.getByRole('link', { name: 'Take the profile assessment' })).toBeInTheDocument();
  });

  it('lets the person pick the dream when none is current, and shows errors', async () => {
    vi.mocked(growthApi.getSetupChecklist).mockResolvedValueOnce({ done: 0, items: [] });
    vi.mocked(dreamApi.listDreams).mockResolvedValueOnce([aDream({ id: 4 }), aDream({ id: 5 })]).mockRejectedValueOnce(new Error('Offline'));
    const { unmount } = renderPage(<BuildMyPlanPage />);
    expect(await screen.findByRole('combobox', { name: 'Dream to plan' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open the plan builder' })).toBeDisabled();
    unmount();
    vi.mocked(growthApi.getSetupChecklist).mockResolvedValueOnce({ done: 0, items: [] });
    renderPage(<BuildMyPlanPage />);
    expect(await screen.findByText('Offline')).toBeInTheDocument();
  });
});

describe('ProfileAssessmentPage (GS-FR-18, GS-FR-19)', () => {
  const take = { id: 1, takenOn: '2026-12-01', answers: PROFILE_STATEMENTS.map(() => 4), total: 40, band: 'ACHIEVER' as const };

  it('scores all ten statements, then saves the take', async () => {
    vi.mocked(growthApi.getProfileAssessment).mockResolvedValue({ takes: [], canTake: true, nextRetakeOn: null });
    vi.mocked(growthApi.takeProfileAssessment).mockResolvedValue({ takes: [take], canTake: false, nextRetakeOn: '2027-03-01' });
    renderPage(<ProfileAssessmentPage />);
    const save = await screen.findByRole('button', { name: 'Save my answers' });
    expect(save).toBeDisabled();
    for (const statement of PROFILE_STATEMENTS) {
      await userEvent.click(within(screen.getByRole('group', { name: statement })).getByRole('button', { name: '4' }));
    }
    expect(screen.getByText('10 of 10 answered, total so far 40')).toBeInTheDocument();
    await userEvent.click(save);
    expect(growthApi.takeProfileAssessment).toHaveBeenCalledWith('token', PROFILE_STATEMENTS.map(() => 4));
    expect(await screen.findByText('Latest result: 40 of 50, Achiever')).toBeInTheDocument();
    expect(screen.getByText(/Your next take opens on 2027-03-01/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Save my answers' })).not.toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '40' })).toBeInTheDocument();
  });

  it('says when a retake is open and shows save and load errors', async () => {
    vi.mocked(growthApi.getProfileAssessment).mockResolvedValueOnce({ takes: [take], canTake: true } as ProfileAssessment);
    vi.mocked(growthApi.takeProfileAssessment).mockRejectedValue(new Error('Too soon'));
    const { unmount } = renderPage(<ProfileAssessmentPage />);
    expect(await screen.findByText(/You can take it again now/)).toBeInTheDocument();
    for (const statement of PROFILE_STATEMENTS) {
      await userEvent.click(within(screen.getByRole('group', { name: statement })).getByRole('button', { name: '2' }));
    }
    await userEvent.click(screen.getByRole('button', { name: 'Save my answers' }));
    expect(await screen.findByText('Too soon')).toBeInTheDocument();
    unmount();
    vi.mocked(growthApi.getProfileAssessment).mockRejectedValueOnce(new Error('Broken'));
    renderPage(<ProfileAssessmentPage />);
    expect(await screen.findByText('Broken')).toBeInTheDocument();
  });
});

describe('ChainPlansPage (GS-FR-25)', () => {
  function aPlan(overrides: Partial<ChainPlan> = {}): ChainPlan {
    return {
      id: null, chainKey: 'fearScore', number: 2, focus: true, score: 8, limitingBelief: null, counterStatement: null, weekAction: null,
      status: 'NOT_STARTED', innerBlockers: [{ id: 5, blocker: 'Afraid to ask', status: 'OPEN' }], ...overrides,
    };
  }

  it('shows the focus chain first with its blockers and saves a plan', async () => {
    vi.mocked(growthApi.listChainPlans).mockResolvedValue([aPlan(), aPlan({ chainKey: 'visionScore', number: 6, focus: false, score: null, innerBlockers: [] })]);
    vi.mocked(growthApi.saveChainPlan).mockResolvedValue([aPlan({ limitingBelief: 'I will fail', status: 'IN_PROGRESS' })]);
    renderPage(<ChainPlansPage />);
    expect(await screen.findByText('Focus barrier')).toBeInTheDocument();
    expect(screen.getByText('Holds you back a lot · 8 of 10')).toBeInTheDocument();
    expect(screen.getByText('Afraid to ask')).toBeInTheDocument();
    expect(screen.queryByText('Take the full check to find your focus barrier.')).not.toBeInTheDocument();
    const [first] = screen.getAllByRole('textbox', { name: 'The limiting belief' });
    await userEvent.type(first, 'I will fail');
    await userEvent.type(screen.getAllByRole('textbox', { name: 'A truer statement' })[0], 'I learn each time');
    await userEvent.type(screen.getAllByRole('textbox', { name: "This week's action" })[0], 'Ask one person');
    await userEvent.click(screen.getAllByRole('combobox', { name: 'Status' })[0]);
    await userEvent.click(screen.getByRole('option', { name: 'In progress' }));
    await userEvent.click(screen.getAllByRole('button', { name: 'Save plan' })[0]);
    expect(growthApi.saveChainPlan).toHaveBeenCalledWith('token', 'fearScore', {
      limitingBelief: 'I will fail', counterStatement: 'I learn each time', weekAction: 'Ask one person', status: 'IN_PROGRESS',
    });
    expect(await screen.findByText('Saved.')).toBeInTheDocument();
  });

  it('asks for the full check when there is no focus chain, and shows errors', async () => {
    vi.mocked(growthApi.listChainPlans).mockResolvedValueOnce([aPlan({ focus: false, innerBlockers: [] })]);
    vi.mocked(growthApi.saveChainPlan).mockRejectedValue(new Error('Status is required'));
    const { unmount } = renderPage(<ChainPlansPage />);
    expect(await screen.findByText('Take the full check to find your focus barrier.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Save plan' }));
    expect(await screen.findByText('This plan could not be saved. Status is required')).toBeInTheDocument();
    unmount();
    vi.mocked(growthApi.listChainPlans).mockRejectedValueOnce(new Error('Down'));
    renderPage(<ChainPlansPage />);
    expect(await screen.findByText('Down')).toBeInTheDocument();
  });
});

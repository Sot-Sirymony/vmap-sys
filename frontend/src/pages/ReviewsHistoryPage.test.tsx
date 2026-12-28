import { monthWords } from '../components/reviews/reviewTime';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as aiApi from '../api/aiApi';
import * as dreamApi from '../api/dreamApi';
import * as goalApi from '../api/goalApi';
import * as reviewApi from '../api/reviewApi';
import * as stepApi from '../api/stepApi';
import * as taskApi from '../api/taskApi';
import * as visionAreaApi from '../api/visionAreaApi';
import { setCurrentLanguage } from '../i18n/translate';
import { answerEmptyLists } from '../test/apiMocks';
import { aDream, aReview, aVisionArea } from '../test/builders';
import { renderPage } from '../test/render';
import { localToday } from '../components/reviews/weeklyReviewModel';
import { ReviewsHistoryPage } from './ReviewsHistoryPage';

vi.mock('../api/aiApi');
vi.mock('../api/aiDailyApi');
vi.mock('../api/dreamApi');
vi.mock('../api/goalApi');
vi.mock('../api/reviewApi');
vi.mock('../api/stepApi');
vi.mock('../api/taskApi');
vi.mock('../api/visionAreaApi');

const allDiligence = {
  diligenceClearVision: true, diligenceWorkedPlan: true, diligenceUsedLeverage: true, diligencePriorityFirst: true, diligenceSmarterRoute: false,
  diligenceRightlyPlanned: true, diligenceRightlyPerformed: true, diligenceExpeditious: false, diligenceEfficient: true, diligenceQualityOutcome: true,
};
const weekly = aReview({ id: 1, reviewType: 'WEEKLY', reviewDate: '2026-11-01T18:00:00', summary: 'A steady week', relatedDreamId: 1, ...allDiligence, diligenceScorePercent: 80 });
const daily = aReview({ id: 2, reviewType: 'DAILY', reviewDate: '2026-11-06T21:00:00', summary: 'Wrote two pages', lessonsLearned: 'Mornings work best' });
const monthly = aReview({ id: 3, reviewType: 'MONTHLY', reviewDate: '2026-10-31T20:00:00', summary: '' });

const DILIGENCE = [
  /vision for this area/, /worked from a plan/, /used tools or partners/, /highest-priority work/, /hard way/,
  /planned this properly/, /standard I would stand behind/, /moved on this promptly/, /time and tools well/, /actually solid/,
];

const row = (text: string) => screen.getByText(text, { selector: 'td, td *' }).closest('tr') as HTMLElement;
const field = (dialog: HTMLElement, name: RegExp) => within(dialog).getByRole('textbox', { name });

async function openNewReview() {
  await userEvent.click(screen.getByRole('button', { name: 'Create review' }));
  return screen.findByRole('dialog');
}

async function chooseType(dialog: HTMLElement, type: string) {
  await userEvent.click(within(dialog).getByRole('combobox', { name: 'Type' }));
  await userEvent.click(await screen.findByRole('option', { name: type }));
}

// Long form pages: each test may take several seconds on a busy CI runner (COV-NFR-05).
describe('ReviewsHistoryPage (CLAUDE.md page 10, V81 FR-81-24)', { timeout: 30000 }, () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    answerEmptyLists([dreamApi, goalApi, reviewApi, visionAreaApi, stepApi, taskApi]);
    vi.mocked(reviewApi.getReviewPeriod).mockResolvedValue({
      reviewType: 'WEEKLY', start: '2026-10-26', end: '2026-11-01', completed: [], stuck: [], overdue: [], waitingRequests: [],
    });
    vi.mocked(reviewApi.listReviews).mockResolvedValue([weekly, daily, monthly]);
    vi.mocked(visionAreaApi.listVisionAreas).mockResolvedValue([aVisionArea({ id: 1, name: 'Career' }), aVisionArea({ id: 2, name: 'Health' })]);
    vi.mocked(dreamApi.listDreams).mockResolvedValue([
      aDream({ id: 1, visionAreaId: 1, title: 'Become a researcher' }),
      aDream({ id: 2, visionAreaId: 2, title: 'Run a marathon' }),
    ]);
    vi.mocked(reviewApi.createReview).mockResolvedValue(weekly);
    vi.mocked(reviewApi.updateReview).mockResolvedValue(weekly);
    vi.mocked(reviewApi.archiveReview).mockResolvedValue(undefined as never);
    vi.mocked(aiApi.getAiStatus).mockResolvedValue({ reason: 'OK' } as never);
  });
  afterEach(() => setCurrentLanguage('en'));

  it('lists reviews by the time they are about, newest first, with the diligence score when the checkup was done', async () => {
    renderPage(<ReviewsHistoryPage />);
    expect(await screen.findByText('A steady week', { selector: 'td, td *' })).toBeInTheDocument();
    const dates = screen.getAllByRole('row').slice(1).map((tableRow) => within(tableRow).queryAllByRole('cell')[2]?.textContent);
    expect(dates).toEqual(['Nov 6, 2026', 'Oct 26 – Nov 1, 2026', 'October 2026']);
    expect(within(row('A steady week')).getByText('Done (80%)')).toBeInTheDocument();
    expect(within(row('Wrote two pages')).getByText('Daily')).toBeInTheDocument();
  });

  it.each([
    ['Daily', ['What moved forward today?', 'What is delayed or blocked?', 'What is the single next action for tomorrow?']],
    ['Quarterly', ['Are these still the right vision areas?', 'What worked and what failed this quarter?', 'What changes for next quarter?']],
  ])('shows the %s review questions', async (type, questions) => {
    renderPage(<ReviewsHistoryPage />);
    await screen.findByText('A steady week', { selector: 'td, td *' });
    const dialog = await openNewReview();
    await chooseType(dialog, type);
    expect(within(dialog).getByText(`${type} review questions`)).toBeInTheDocument();
    for (const question of questions) {
      expect(within(dialog).getByText(question)).toBeInTheDocument();
    }
  });

  it('writes only daily and quarterly reviews in the form; weekly and monthly have their guided reviews (V81)', async () => {
    renderPage(<ReviewsHistoryPage />);
    await screen.findByText('A steady week', { selector: 'td, td *' });
    const dialog = await openNewReview();
    await userEvent.click(within(dialog).getByRole('combobox', { name: 'Type' }));
    expect((await screen.findAllByRole('option')).map((option) => option.textContent)).toEqual(['Daily', 'Quarterly']);
  });

  it('starts filtered to one type from a review page\'s Past reviews link', async () => {
    renderPage(<ReviewsHistoryPage />, { route: '/reviews/history?type=WEEKLY' });
    expect(await screen.findByText('A steady week', { selector: 'td, td *' })).toBeInTheDocument();
    expect(screen.queryByText('Wrote two pages', { selector: 'td, td *' })).not.toBeInTheDocument();
  });

  it('edits a monthly review in the guided monthly review (FR-81-25)', async () => {
    renderPage(<ReviewsHistoryPage />);
    await screen.findByText('A steady week', { selector: 'td, td *' });
    const monthlyRow = screen.getAllByRole('row').find((tableRow) => within(tableRow).queryByText('Monthly')) as HTMLElement;
    await userEvent.click(within(monthlyRow).getByRole('button', { name: 'Review actions' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Edit' }));
    expect(await screen.findByRole('dialog', { name: 'Monthly review: October 2026' })).toBeInTheDocument();
  });

  it('offers an unsaved daily review back after a reload (V110 AC-110-19)', async () => {
    const view = renderPage(<ReviewsHistoryPage />);
    await screen.findByText('A steady week', { selector: 'td, td *' });
    await userEvent.type(field(await openNewReview(), /^Summary/), 'Finished the outline');
    window.dispatchEvent(new Event('pagehide'));
    view.unmount();
    renderPage(<ReviewsHistoryPage />);
    await screen.findByText('A steady week', { selector: 'td, td *' });
    const dialog = await openNewReview();
    await userEvent.click(await within(dialog).findByRole('button', { name: 'Restore what you typed' }));
    expect(field(dialog, /^Summary/)).toHaveValue('Finished the outline');
  });

  it('saves a daily review without the diligence checkup', async () => {
    renderPage(<ReviewsHistoryPage />);
    await screen.findByText('A steady week', { selector: 'td, td *' });
    const dialog = await openNewReview();
    await chooseType(dialog, 'Daily');
    expect(within(dialog).queryByText('Diligence checkup')).not.toBeInTheDocument();
    await userEvent.type(field(dialog, /^Summary/), 'Finished the outline');
    await userEvent.type(field(dialog, /^Next Actions/), 'Write the methods');
    await userEvent.type(field(dialog, /grateful for/), 'My supervisor');
    await userEvent.click(within(dialog).getAllByRole('button', { name: 'Create review' }).at(-1)!);

    await waitFor(() => expect(reviewApi.createReview).toHaveBeenCalledWith('token', expect.objectContaining({
      reviewType: 'DAILY', summary: 'Finished the outline', nextActions: 'Write the methods', gratitudeNote: 'My supervisor',
    }), expect.any(String)));
    expect(vi.mocked(reviewApi.createReview).mock.calls[0][1]).not.toHaveProperty('diligenceClearVision');
  });

  it('offers only the dreams in the chosen vision area, and clears a dream from another area', async () => {
    renderPage(<ReviewsHistoryPage />);
    await screen.findByText('A steady week', { selector: 'td, td *' });
    const dialog = await openNewReview();
    await userEvent.click(within(dialog).getByRole('combobox', { name: 'Dream' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Run a marathon' }));
    await userEvent.click(within(dialog).getByRole('combobox', { name: 'Vision Area' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Career' }));
    expect(within(dialog).getByRole('combobox', { name: 'Dream' })).not.toHaveTextContent('Run a marathon');
    await userEvent.click(within(dialog).getByRole('combobox', { name: 'Dream' }));
    expect(screen.getByRole('option', { name: 'Become a researcher' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Run a marathon' })).not.toBeInTheDocument();
  });

  it('edits a weekly review in the guided review with its saved checkup answers, and never carries the gratitude note over', async () => {
    renderPage(<ReviewsHistoryPage />);
    await screen.findByText('A steady week', { selector: 'td, td *' });
    await userEvent.click(within(row('A steady week')).getByRole('button', { name: 'Review actions' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Edit' }));
    const dialog = await screen.findByRole('dialog', { name: 'Weekly review: Oct 26 – Nov 1, 2026' });
    await userEvent.click(await within(dialog).findByRole('button', { name: 'Next' }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Next' }));
    await userEvent.type(field(dialog, /What would you do differently/), 'Protect mornings');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Next' }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Next' }));
    await userEvent.click(within(dialog).getByRole('button', { name: /Diligence checkup/ }));
    expect(within(within(dialog).getByRole('group', { name: DILIGENCE[0] })).getByRole('button', { name: 'Yes' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(within(dialog).getByRole('button', { name: /Something you are grateful for/ }));
    expect(field(dialog, /grateful for/)).toHaveValue('');
    // A finished review is saved again, not kept as a draft.
    expect(within(dialog).queryByRole('button', { name: 'Save and finish later' })).not.toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(reviewApi.updateReview).toHaveBeenCalledWith('token', 1, expect.objectContaining({
      reviewType: 'WEEKLY', lessonsLearned: 'Protect mornings', relatedDreamId: 1, diligenceSmarterRoute: false, diligenceExpeditious: false,
      summary: 'A steady week', draft: false,
    })));
  });

  it('archives a review with a way to undo', async () => {
    renderPage(<ReviewsHistoryPage />);
    await screen.findByText('A steady week', { selector: 'td, td *' });
    await userEvent.click(within(row('A steady week')).getByRole('button', { name: 'Review actions' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Archive' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Archive' }));
    await waitFor(() => expect(reviewApi.archiveReview).toHaveBeenCalledWith('token', 1));
    expect(await screen.findByRole('button', { name: 'Undo' })).toBeInTheDocument();
  });

  it('filters by review type, dream and search, and says when nothing matches', async () => {
    renderPage(<ReviewsHistoryPage />);
    await screen.findByText('A steady week', { selector: 'td, td *' });
    await userEvent.click(within(screen.getByText('Review Type', { selector: 'label' })).getByRole('combobox'));
    await userEvent.click(await screen.findByRole('option', { name: 'Daily' }));
    expect(screen.getByText('Wrote two pages', { selector: 'td, td *' })).toBeInTheDocument();
    expect(screen.queryByText('A steady week', { selector: 'td, td *' })).not.toBeInTheDocument();

    await userEvent.type(screen.getByRole('searchbox', { name: 'Search reviews' }), 'mornings');
    expect(screen.getByText('Wrote two pages', { selector: 'td, td *' })).toBeInTheDocument();
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search reviews' }), 'zzz');
    expect(screen.getByText('No reviews match these filters.')).toBeInTheDocument();
  });

  it('cancels an edit and starts the next review blank', async () => {
    renderPage(<ReviewsHistoryPage />);
    await screen.findByText('A steady week', { selector: 'td, td *' });
    await userEvent.click(within(row('Wrote two pages')).getByRole('button', { name: 'Review actions' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Edit' }));
    const editDialog = await screen.findByRole('dialog', { name: 'Edit Review' });
    await userEvent.click(within(editDialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Edit Review' })).not.toBeInTheDocument());
    const dialog = await openNewReview();
    expect(within(dialog).getByRole('combobox', { name: 'Type' })).toHaveTextContent('Daily');
    expect(field(dialog, /^Summary/)).toHaveValue('');
  });

  it('archives several reviews at once, and restores an archived one', async () => {
    renderPage(<ReviewsHistoryPage />);
    await screen.findByText('A steady week', { selector: 'td, td *' });
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Weekly review Oct 26 – Nov 1, 2026' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Daily review Nov 6, 2026' }));
    await userEvent.click(screen.getByRole('button', { name: 'Archive selected (2)' }));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Archive' }));
    await waitFor(() => expect(reviewApi.archiveReview).toHaveBeenCalledTimes(2));

    vi.mocked(reviewApi.listReviews).mockResolvedValue([{ ...weekly, archived: true }]);
    vi.mocked(reviewApi.restoreReview).mockResolvedValue(undefined);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Show archived' }));
    await waitFor(() => expect(reviewApi.listReviews).toHaveBeenLastCalledWith('token', true));
    expect(await screen.findByText('Archived')).toBeInTheDocument();
    await userEvent.click(within(row('A steady week')).getByRole('button', { name: 'Review actions' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Restore' }));
    await waitFor(() => expect(reviewApi.restoreReview).toHaveBeenCalledWith('token', 1));
  });

  it('filters by vision area and rank', async () => {
    vi.mocked(reviewApi.listReviews).mockResolvedValue([{ ...weekly, relatedVisionAreaId: 1, letterRank: 'A' }, daily]);
    renderPage(<ReviewsHistoryPage />);
    await screen.findByText('A steady week', { selector: 'td, td *' });
    await userEvent.click(within(screen.getByText('Vision Area', { selector: 'label' })).getByRole('combobox'));
    await userEvent.click(await screen.findByRole('option', { name: 'Health' }));
    expect(screen.getByText('No reviews match these filters.')).toBeInTheDocument();
    await userEvent.click(within(screen.getByText('Vision Area', { selector: 'label' })).getByRole('combobox'));
    await userEvent.click(await screen.findByRole('option', { name: 'Career' }));
    expect(screen.getByText('A steady week', { selector: 'td, td *' })).toBeInTheDocument();
    expect(screen.queryByText('Wrote two pages', { selector: 'td, td *' })).not.toBeInTheDocument();
  });

  it('says when there are no reviews yet', async () => {
    vi.mocked(reviewApi.listReviews).mockResolvedValue([]);
    renderPage(<ReviewsHistoryPage />);
    expect(await screen.findByText('No reviews yet.')).toBeInTheDocument();
  });

  it('shows the review form in Khmer (COV-NFR-08)', async () => {
    setCurrentLanguage('km');
    renderPage(<ReviewsHistoryPage />);
    await screen.findByText('A steady week', { selector: 'td, td *' });
    await userEvent.click(screen.getByRole('button', { name: 'បង្កើតការពិនិត្យ' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('សង្ខេប')).toBeInTheDocument();
  });

  it('lists reviews a dream rhythm makes due and starts one with its type and dream filled in (V31 DC-FR-50)', async () => {
    vi.mocked(reviewApi.listDueReviews).mockResolvedValue([
      { dreamId: 2, dreamTitle: 'Run a marathon', reviewType: 'MONTHLY', dueSince: '2026-11-01' },
    ]);
    renderPage(<ReviewsHistoryPage />);
    // A due quarterly review opens the form with its dream; a due monthly one opens its guided review.
    expect(await screen.findByText(/Monthly review of "Run a marathon"/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Start this review' }));
    // V81 (FR-81-17): a due monthly review opens the guided monthly review of this month, for its dream.
    const month = localToday().slice(0, 7);
    const dialog = await screen.findByRole('dialog', { name: `Monthly review: ${monthWords(month)}` });
    expect(await within(dialog).findByRole('heading', { name: 'Your dreams' })).toBeInTheDocument();
    for (let step = 0; step < 3; step += 1) {
      await userEvent.click(within(dialog).getByRole('button', { name: 'Next' }));
    }
    await userEvent.click(within(dialog).getByRole('button', { name: 'Finish review' }));
    await waitFor(() => expect(reviewApi.createReview).toHaveBeenCalledWith('token', expect.objectContaining({
      reviewType: 'MONTHLY', draft: false, relatedDreamId: 2, relatedVisionAreaId: 2,
    }), expect.any(String)));
  });
});

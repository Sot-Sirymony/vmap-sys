import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { ObstacleType } from '../types/vision';
import { HELPER_CATEGORIES } from '../utils/helperCategories';
import { interfaceText } from './khmerV71.test';
import { km } from './km';

/** V76 (BRD V76.0.0, NFR-76-08): every string of the gap flow in Build my plan, and its server messages, in Khmer. */
const CHANGED = [
  'components/common/PlanHoursCard.tsx',
  'components/plan-builder/DatePreview.tsx',
  'components/plan-builder/DatesStage.tsx',
  'components/plan-builder/GapHelpers.tsx',
  'components/plan-builder/GapSheet.tsx',
  'components/plan-builder/GapsSummary.tsx',
  'components/plan-builder/HelpersStage.tsx',
  'components/plan-builder/MissingHours.tsx',
  'components/plan-builder/PlanHours.tsx',
  'components/plan-builder/ReviewStage.tsx',
  'components/plan-builder/ScheduleStage.tsx',
  'components/plan-builder/QuickAdd.tsx',
  'components/plan-builder/StepNeeds.tsx',
  'components/plan-builder/StepSwitcher.tsx',
  'components/plan-builder/StepTasks.tsx',
  'components/plan-builder/StepsCoverage.tsx',
  'components/plan-builder/StepsStage.tsx',
  'components/plan-builder/TaskChips.tsx',
  'components/plan-builder/TaskRow.tsx',
  'components/plan-builder/TasksStage.tsx',
  'components/plan-builder/WeekChart.tsx',
  'components/plan-builder/WeeksPart.tsx',
  'components/plan-builder/WhenStage.tsx',
  'components/plan-builder/draftGaps.ts',
  'components/plan-builder/usePlanLoad.ts',
  'components/plan-builder/PlanAdded.tsx',
  'pages/PlanBuilderPage.tsx',
  'components/plan-builder/AddPlanBar.tsx',
  'components/plan-builder/AddSummary.tsx',
  'components/plan-builder/BuilderNav.tsx',
  'components/plan-builder/PlanTree.tsx',
  'components/plan-builder/ReviewIssues.tsx',
  'components/plan-builder/UndoLastAdd.tsx',
  'components/plan-builder/reviewList.ts',
  'components/plan-builder/rhythmWords.ts',
  'components/plan-builder/useAiReview.ts',
  'components/plan-builder/useBeforeAdding.ts',
  'components/plan-builder/useRuleCheck.ts',
];

/** The rule messages the server sends, and the texts passed to tr() by name. */
const LISTED = [
  'A gap on this step does not say what is missing.', 'Say what exactly is missing.', 'These steps wait for each other.',
  'Let one of them start any time.', 'This step is missing something and has no helper yet.',
  'Say if the step has everything it needs, or what is missing.',
  // Phase 2: tasks.
  "This task is due after its step's date ({date}).", "This task can't start yet but does not say why.",
  "This task can't start yet and has no helper.", 'Add a helper, or a step to find one.', '15 min', '30 min', '1 h', '2 h', 'Half day (4 h)',
  // Phase 3: dates, weeks and reviews.
  "After its dream's date ({date}).", "After this goal's date ({date}).", "After this step's date ({date}).", 'Move the goal to {date}',
  'Move the step to {date}', 'On Today and Reviews; in your reminder email if reminders are on.',
  'On Reviews; in your reminder email if reminders are on.', 'Some weeks have more work than your hours.',
  'Spread the work, give it more time, or keep it as it is.',
  "Your dream's target date has passed. Choose a new one first.", "Your dream's date is a fixed deadline, and this needs a later date.",
  "Its goal is already in your plan with an earlier date. Change the goal's date on the Timeline.",
  "Its step is already in your plan with an earlier date. Change the step's date on the Timeline.",
  'Some weeks are still too full. Nothing more can move without going past its step or goal date.',
  'No later date makes every week fit. Try more hours a week, or less work.', "Your dream's date is a fixed deadline, so it can't move.",
  'Your dream has no target date from today on yet. Choose one first.', 'Say how many hours a week you have first.',
  'Choose a day from 1 to 28, or the last day of the month.',
  // Phase 4: check and add. The counts pass through a helper, and the server sends the rest.
  '1 goal', '{count} goals', '1 step', '{count} steps', '1 task', '{count} tasks', '1 obstacle', '{count} obstacles', '1 helper on them',
  '{count} helpers on them', '1 new contact (To contact)', '{count} new contacts (To contact)', '1 link to someone already in Partners',
  '{count} links to people already in Partners', 'Every item is in the right place', 'The dream and goals are clear and measurable',
  'Steps and tasks are complete', 'Dates fit together', 'Blockers are in the right place', 'Gaps point to the right kind of helper',
  'Every suggested detail is confirmed by you', 'The check is up to date', 'A new helper needs a name or a role.', 'A risk needs a title.',
  'Some of this plan has changed since. Archive items one by one on the vision map.', 'Ask AI to look',
];

/** FR-76-07: the line for each kind of gap, as usualHelp() writes it. */
const usualHelpLines = () => {
  const source = readFileSync(resolve(__dirname, '../utils/helperCategories.ts'), 'utf8');
  return HELPER_CATEGORIES.map(({ type }: { type: ObstacleType }) =>
    new RegExp(`${type}: '([^']+ usually helps)'`).exec(source)?.[1] ?? type);
};

describe('V76 Khmer entries (NFR-76-08)', () => {
  it.each(CHANGED)('%s has a Khmer entry for every string', (file) => {
    const source = readFileSync(resolve(__dirname, '..', file), 'utf8');
    expect(interfaceText(source).filter((text) => !(text in km))).toEqual([]);
  });

  it('has the server messages and the line for each kind of gap', () => {
    expect([...LISTED, ...usualHelpLines()].filter((text) => !(text in km))).toEqual([]);
  });
});

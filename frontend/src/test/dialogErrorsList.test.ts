import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * V94 (FR-94-40): every file that opens a dialog is listed here with where its
 * action errors go. A new dialog that is not listed fails the check, so its
 * author has to decide, and an action that calls the server has to name the
 * test that refuses its request (DESIGN.md: "An action started in a dialog shows its
 * error in that dialog; the dialog closes only on success.").
 */
const ROOT = resolve(__dirname, '..');
const PAGES = 'pages/crudDialogErrors.test.tsx';
const GROUPS = 'test/dialogErrorsGroups.test.tsx';
const SHARED = 'components/common/dialogErrors.test.tsx';

/** Groups A, B and C: the action's error used to show behind the dialog. File → the test that refuses its request. */
const TESTED: Record<string, string> = {
  'components/communication/FollowUpDialog.tsx': 'components/support/answering.test.tsx',
  'components/support/useAnswerDialog.tsx': 'components/support/answering.test.tsx',
  'components/admin/ClaudeConnectorAdminCard.tsx': 'components/admin/ClaudeConnectorAdminCard.test.tsx',
  'components/strengths/CompareDialog.tsx': 'components/strengths/CompareDialog.test.tsx',
  'components/money/DreamMoneyDialog.tsx': 'components/money/DreamMoneyCard.test.tsx',
  'components/money/PaidDialog.tsx': 'components/money/StepCostLine.test.tsx',
  'components/money/ShortageDialog.tsx': 'components/money/ShortageDialog.test.tsx',
  'components/situation/ShareSituationDialog.tsx': 'components/situation/ShareWithCoachCard.test.tsx',
  'components/strengths/GapActionDialog.tsx': 'components/strengths/GapActionDialog.test.tsx',
  'components/situation/FilesCard.tsx': 'components/situation/FilesCard.test.tsx',
  'components/situation/ReadDialog.tsx': 'components/situation/FilesCard.test.tsx',
  'components/common/BulkArchiveAction.tsx': 'components/common/BulkArchiveAction.test.tsx',
  'components/cohorts/CohortRow.tsx': 'pages/CohortsPage.test.tsx',
  'components/common/ConfirmDialog.tsx': SHARED,
  'components/common/ConnectedAppsCard.tsx': GROUPS,
  'components/common/CrudModalForm.tsx': SHARED,
  'components/common/PlanFormWindow.tsx': PAGES,
  'components/common/RowActionsMenu.tsx': SHARED,
  'components/coaching/WhatChangedDialog.tsx': 'components/record-detail/RecordDetail.planFields.test.tsx',
  'components/excel/UndoImport.tsx': 'pages/ImportExportPage.test.tsx',
  'components/growth/LifeAreaSelect.tsx': GROUPS,
  'components/inner-blockers/InnerBlockerList.tsx': GROUPS,
  'components/move/MoveDatesDialog.tsx': GROUPS,
  'components/progress/WorkedOut.tsx': 'components/progress/WorkedOut.test.tsx',
  'components/plan-builder/DatePreview.tsx': 'components/plan-builder/PlanBuilderV76When.test.tsx',
  'components/plan-builder/UndoLastAdd.tsx': GROUPS,
  'components/record-detail/BlockerReasonDialog.tsx': 'components/record-detail/RecordDetail.test.tsx',
  'components/record-detail/RecordDetail.tsx': GROUPS,
  'components/record-detail/TopRecordWindow.tsx': 'components/record-detail/TopRecords.v142.test.tsx',
  'components/report/FinaliseCheckDialog.tsx': GROUPS,
  'components/report/MoveToSeriesDialog.tsx': GROUPS,
  'components/report/ReportReviewDialog.tsx': 'pages/ManagementReportPage.test.tsx',
  'components/security/BehaviourCheckCard.tsx': GROUPS,
  'components/streamline/StreamlineGround.tsx': GROUPS,
  'components/today/HabitsBlock.tsx': GROUPS,
  'components/tasks/AddToWeekDialog.tsx': 'components/tasks/WeekPlanView.v111.test.tsx',
  'components/today/TodayRow.tsx': 'components/today/TodayRow.v71.test.tsx',
  'components/vision-map/PlanShareCard.tsx': 'pages/sharingV108.test.tsx',
  'components/vision-map/timeline/MoveWholeDialog.tsx': 'components/vision-map/VisionMapTimeline.v49.test.tsx',
  'components/vision-map/tree/TreeSelectionBar.tsx': 'components/vision-map/VisionMapTree.flows.test.tsx',
  'context/ArchiveContext.tsx': 'context/ArchiveContext.test.tsx',
  'hooks/useBulkChange.tsx': 'hooks/useBulkChange.test.tsx',
  'hooks/useTimelineActions.tsx': 'hooks/useTimelineActions.test.tsx',
  'pages/CohortsPage.tsx': 'pages/CohortsPage.test.tsx',
  'pages/CommunicationBuilderPage.tsx': PAGES,
  'pages/DreamCoachPage.tsx': 'pages/DreamCoachPage.test.tsx',
  'pages/DreamsPage.tsx': PAGES,
  'pages/GoalsPage.tsx': PAGES,
  'pages/HelpersPage.tsx': GROUPS,
  'pages/IssueReportsPage.tsx': GROUPS,
  'pages/ObstaclesPage.tsx': PAGES,
  'pages/PartnersPage.tsx': PAGES,
  'pages/PlanBuilderPage.tsx': 'pages/PlanBuilderPage.test.tsx',
  'pages/ReviewsHistoryPage.tsx': PAGES,
  'pages/SavedReportPage.tsx': GROUPS,
  'pages/SharedByMePage.tsx': 'pages/sharingV108.test.tsx',
  'pages/StepsPage.tsx': PAGES,
  'pages/StreamlineReviewPage.tsx': GROUPS,
  'pages/StrengthsPage.tsx': GROUPS,
  'pages/TasksBoardPage.tsx': PAGES,
  'pages/VisionAreasPage.tsx': PAGES,
};

/** Group D: showed its error inside before V94 and now uses the shared FormError. */
const SHARED_LOOK = [
  'components/admin/RoleEditor.tsx', 'components/admin/UserDialogs.tsx', 'components/ai/MarkBlockedDialog.tsx', 'components/modules/BringBackTextDialog.tsx',
  'components/coaching/BreakDownDialog.tsx', 'components/coaching/GapStepDialog.tsx', 'components/common/ReportIssueModal.tsx',
  'components/forms/DreamWizard.tsx', 'components/forms/VisionAreaWizard.tsx', 'components/growth/EditDreamDialog.tsx',
  'components/growth/StepPathDialog.tsx', 'components/obstacles/AskForHelpDialog.tsx', 'components/obstacles/CloseObstacleDialog.tsx',
  'components/obstacles/GetHelpDialog.tsx', 'components/obstacles/HelperAction.tsx', 'components/partners/ContactLogCard.tsx',
  'components/report/ReportCoachShareCard.tsx', 'components/report/ReportShareCard.tsx', 'components/reviews/GuidedMonthlyReview.tsx',
  'components/reviews/GuidedWeeklyReview.tsx', 'components/strengths/GapCoverDialog.tsx', 'components/today/AddToTodayDialog.tsx',
  'components/today/PlanMyDayDialog.tsx', 'components/vision-map/DreamEditDialog.tsx', 'components/who-can-help/AddWhoCanHelpDialog.tsx',
];

/** Shows its own error or save state inside the dialog, in a form that fits it, as before V94. */
const OWN_LOOK: Record<string, string> = {
  'components/common/BulkDialogs.tsx': 'asks before anything is sent; nothing can be refused yet',
  'components/settings/AppearancePreview.tsx': 'deletes the example on the page only; nothing is sent',
  'components/common/RowValue.tsx': 'the date window only picks; a refusal stands under the row (V103)',
  'components/admin/SecuritySaveDialog.tsx': 'each part shows its own result (V119)',
  'components/admin/UserDetailPanel.tsx': 'the side panel shows its own error',
  'components/modules/ModuleTextForm.tsx': 'only asks about the language; the form shows its own error (V119)',
  'components/common/GoalSynergyDialog.tsx': 'each link shows its own error',
  'components/reminders/ReminderExampleDialog.tsx': 'only reads the example',
  'components/report/ReportPreviewDialog.tsx': 'only reads the preview',
  'components/report/SeriesTrendDialog.tsx': 'only reads the trend',
  'components/security/BehaviourGate.tsx': 'the verify question shows its own error',
  'components/security/TwoFactorRequirementGate.tsx': 'Later closes it; there is nothing to refuse',
  'components/step-up/StepUpDialog.tsx': 'the code form shows its own error',
  'components/streamline/StreamlineStart.tsx': 'the start panel shows its own error',
  'components/vision-map/timeline/UndatedBanner.tsx': 'each item shows its own error beside its date',
  'components/vision-map/timeline/useTimelineWork.tsx': 'the question closes first; a refusal stands under the row (V103)',
  'components/today/CatchUpDialog.tsx': 'Not saved with Try again on the item (V71)',
  'components/today/CloseDayDialog.tsx': 'Not saved with Try again by the part (V71)',
  'components/today/CustomiseTodayDialog.tsx': 'the choices show their own error',
  'components/today/DayLoad.tsx': 'the hours form shows its own error',
  'context/NextActionPromptContext.tsx': 'the question shows its own error',
  'components/ai/chat/ConversationHistory.tsx': 'ConfirmDialog shows it (V132)',
  'pages/VersesPage.tsx': 'ConfirmDialog shows it (V136)',
  'components/common/LeaveQuestion.tsx': 'only asks; nothing is sent (V119)',
};

/** Opens a panel around other parts, or changes only what is on the screen: no request of its own. */
const NO_REQUEST = [
  'components/ai/DreamCoachLauncher.tsx', 'components/ai/page-assistant/PageAssistant.tsx',
  'components/ai/plan-assistant/PlanAssistant.tsx', 'components/common/BottomSheet.tsx', 'components/common/CommandPalette.tsx',
  'components/common/EnergyOvercommitDialog.tsx', 'components/common/Modal.tsx', 'components/common/ParentFirstDialog.tsx',
  'components/common/ShortcutHelp.tsx',
  'components/dashboard/BlockedDialog.tsx', 'components/dashboard/PhoneFilters.tsx', 'components/follow-ups/FollowUpHistory.tsx', 'components/report/HealthDefinitionsDialog.tsx', 'components/layout/CustomiseSidebarDialog.tsx',
  'components/layout/Sidebar.tsx', 'components/move/ResumeDreamOffer.tsx', 'components/plan-builder/BuilderNav.tsx',
  'components/plan-builder/GapSheet.tsx', 'components/plan-builder/Sheet.tsx', 'components/plan-builder/StepNeeds.tsx',
  'components/plan-builder/parts.tsx', 'components/plan-checklist/NothingNeededDialog.tsx', 'components/in-place/RecordDrawer.tsx',
  'components/move/MoveToDialog.tsx', 'components/vision-map/tree/PhoneControls.tsx', 'pages/DreamDetailPage.tsx', 'pages/TodayPage.tsx',
];

const OPENS_DIALOG = /<(Modal|Dialog|Drawer|SwipeableDrawer|Sheet|BottomSheet|ConfirmDialog|CrudModalForm|PlanFormWindow)\b/;

const read = (file: string) => readFileSync(resolve(ROOT, file), 'utf8');
const dialogFiles = readdirSync(ROOT, { recursive: true, encoding: 'utf8' })
  .map((file) => file.replaceAll('\\', '/'))
  .filter((file) => file.endsWith('.tsx') && !/\.test\.tsx$/.test(file) && !file.startsWith('test/'))
  .filter((file) => OPENS_DIALOG.test(read(file)));
const listed = [...Object.keys(TESTED), ...SHARED_LOOK, ...Object.keys(OWN_LOOK), ...NO_REQUEST];

describe('every dialog says where its errors go (V94, FR-94-40)', () => {
  it('lists each file that opens a dialog once, and no file that does not', () => {
    expect(dialogFiles.filter((file) => !listed.includes(file))).toEqual([]);
    expect(listed.filter((file) => !dialogFiles.includes(file))).toEqual([]);
    expect(new Set(listed).size).toBe(listed.length);
  });

  it.each(Object.entries(TESTED))('%s has a test that refuses its request', (file, test) => {
    expect(read(test)).toMatch(/expectErrorInDialog\(|refusedFields\(/);
    if (test === PAGES || test === GROUPS) {
      const name = file.split('/').at(-1)!.replace('.tsx', '');
      const opened = { PlanFormWindow: 'GoalsPage', FinaliseCheckDialog: 'SavedReportPage', MoveToSeriesDialog: 'SavedReportPage', UndoLastAdd: 'useLastPlanNotice', HabitsBlock: 'TodayPage', MoveDatesDialog: 'TodayPage', CohortRow: 'CohortsPage' }[name] ?? name;
      expect(read(test)).toContain(opened);
    }
  });

  it.each(SHARED_LOOK)('%s shows its error with FormError', (file) => {
    expect(read(file)).toMatch(/<FormError\b|<CrudModalForm\b/);
  });
});

import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { languageProblems } from '../test/oneLanguage';
import { km } from './km';

const SRC = resolve(__dirname, '..');

/** Read by admins only, or no texts of the interface at all. */
const NOT_READ = [
  'api/', 'design/', 'i18n/', 'test/', 'components/admin/', 'theme.ts',
  // Pages behind an admin permission (App.tsx), with the parts and lists only they use.
  'pages/AiSettingsPage.tsx', 'pages/CohortsPage.tsx', 'pages/GrowthMetricsPage.tsx', 'pages/InterfaceTextPage.tsx',
  'pages/IssueReportsPage.tsx', 'pages/ModuleContentPage.tsx', 'pages/RolesPage.tsx', 'pages/SecurityAccessPage.tsx',
  'pages/SecurityLogPage.tsx', 'pages/SecuritySettingsPage.tsx', 'pages/TwoFactorAdminPage.tsx', 'pages/UsersPage.tsx',
  'components/ai/ApprovedResourcesCard.tsx', 'components/ai/PageMetricsCard.tsx', 'utils/securityCatalogue.ts',
  // Each statement stands with its own Khmer beside it (aKm, bKm).
  'utils/workStyleAssessment.ts',
];

/** The one list of exceptions: what stays as it is, where, and why. A line that is not needed any more fails too. */
const EXCEPTIONS: [file: string, text: string, why: string][] = [
  ['utils/localDate.ts', 'Intl.DateTimeFormat()', 'reads the time zone, shows no date'],
  ['utils/localDate.ts', "new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', "
    + "hour: 'numeric', minute: 'numeric', second: 'numeric', })", "works out the person's day, shows no date"],
  ['components/common/SharedPageFrame.tsx', 'Vision Map', 'the name of the app'],
  ['components/daily-log/steps.ts', "new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone })", 'reads the hour in a time zone, shows no date'],
  ['components/forms/DreamFormFields.tsx', 'https://...', 'the shape of an address'],
  ['components/forms/HelperForm.tsx', 'https://', 'the shape of an address'],
  ['components/vision-map/DreamEditDialog.tsx', 'https://...', 'the shape of an address'],
  ['components/growth/LogPage.tsx', "field.maxLength?.toLocaleString('en')", 'a number'],
  ['components/growth/LogPage.tsx', "field.maxLength.toLocaleString('en')", 'a number'],
  ['components/report/ReportCommentaryCard.tsx', "text.length.toLocaleString('en-US')", 'a number'],
  ['components/report/ReportCommentaryCard.tsx', "MAX_SECTION.toLocaleString('en-US')", 'a number'],
  ['components/layout/Header.tsx', 'Vision Map', 'the name of the app'],
  ['pages/ConnectPage.tsx', 'Vision Map', 'the name of the app'],
  ['layouts/AuthLayout.tsx', 'Vision Mapping Management System', 'the name of the app, as the logo shows it'],
  ['components/plan-builder/StepsStage.tsx', 'My steps do not reach this goal yet. Which result is a step still missing for?', 'sent to the AI, not shown'],
  ['components/plan-builder/TasksStage.tsx', 'My tasks do not finish this step yet. Which result is a task still missing for?', 'sent to the AI, not shown'],
  ['components/plan-builder/goalStep.ts', 'What is still missing from my goals?', 'sent to the AI, not shown'],
  ['components/report/ReportExportTab.tsx', 'English', 'a language in its own script'],
  ['components/report/ReportExportTab.tsx', 'ខ្មែរ (Khmer)', 'a language in its own script'],
  ['pages/AccountSettingsPage.tsx', 'English', 'a language in its own script'],
  ['components/settings/AppearancePreview.tsx', 'Search PubMed', 'a sample plan that shows the look'],
  ['components/settings/AppearancePreview.tsx', '12 Aug', 'a sample plan that shows the look'],
  ['components/settings/AppearancePreview.tsx', 'Summarize key findings', 'a sample plan that shows the look'],
  ['components/settings/AppearancePreview.tsx', '19 Aug', 'a sample plan that shows the look'],
  ['components/vision-map/timeline/TimelineToolbar.tsx', 'Page Up / Page Down', 'names of keys'],
  ['components/vision-map/timeline/timelineText.ts', "date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })", 'the English form of V124; Khmer uses formatDate'],
  ['hooks/useCrudEntity.ts', 'Permanently deleted', 'the first part of a text that has its Khmer entry'],
  ['pages/DailyLogPage.tsx', 'Intl.DateTimeFormat()', 'reads the time zone, shows no date'],
  ['pages/EmailSignInPage.tsx', 'name@example.com', 'the shape of an address'],
  ['pages/ForgotPasswordPage.tsx', 'name@example.com', 'the shape of an address'],
  ['pages/LoginPage.tsx', 'name@example.com', 'the shape of an address'],
  ['pages/RegisterPage.tsx', 'name@example.com', 'the shape of an address'],
  ['pages/RegisterPage.tsx', 'ABCD2345', 'the shape of a code'],
  ['pages/TwoFactorChallengePage.tsx', 'ABCDE-FGHJK', 'the shape of a code'],
  ['utils/communicationMessageGenerator.ts', 'Would you be open to a short conversation about this? No pressure either way, and thank you for considering it.', 'part of a message the person sends and edits'],
  ['utils/pageFailures.ts', 'Not an Error', 'a line of the failure log'],
  ['utils/deviceNotifications.ts', 'Samsung Internet', 'the name of a browser'],
];

function sources(folder = SRC): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /\.tsx?$/.test(entry.name) && !/\.(test|d)\.tsx?$/.test(entry.name) ? [relative(SRC, path)] : [];
  }).filter((file) => !NOT_READ.some((skipped) => file.startsWith(skipped)));
}

const problemsOf = (source: string) => languageProblems(source, (text) => text in km);

describe('one language on every page (FR-114-13)', () => {
  const files = sources();
  const problems = files.flatMap((file) => problemsOf(readFileSync(join(SRC, file), 'utf8')).map((problem) => ({ file, ...problem })));

  it('finds no English and no odd date on a page for people who are not admins', () => {
    expect(files.length).toBeGreaterThan(300);
    const wrong = problems.filter(({ file, text }) => !EXCEPTIONS.some(([where, what]) => file === where && text === what))
      .map(({ file, line, kind, text }) => `${file}:${line} ${kind}: ${text}`);
    expect(wrong).toEqual([]);
  });

  it('keeps no exception that is not needed', () => {
    expect(EXCEPTIONS.filter(([file, text]) => !problems.some((problem) => problem.file === file && problem.text === text))).toEqual([]);
  });

  it.each([
    ['a sentence written into the page', '<p>Nobody translated this</p>', 'Nobody translated this'],
    ['a name for screen readers', "<Select SelectDisplayProps={{ 'aria-label': 'Some kind' }} />", 'Some kind'],
    ['a message', "showToast('Saved it all')", 'Saved it all'],
    ['a text without Khmer', "tr('No such text here')", 'No such text here'],
    ['one of two texts', "<b>{open ? tr('Open') : 'Shut now'}</b>", 'Shut now'],
    ['a list of names', "const NAMES = ['Things nobody translated'];", 'Things nobody translated'],
    ['a date the way the browser is set', '<i>{day.toLocaleDateString()}</i>', 'day.toLocaleDateString()'],
  ])('fails on %s', (_, source, text) => {
    expect(problemsOf(source).map((problem) => problem.text)).toEqual([text]);
  });

  it('accepts a translated page', () => {
    expect(problemsOf("<p title={tr('Open')} className=\"Some Class\">{tr('Try again')} {formatDate(day)}</p>").filter((problem) => problem.text !== 'Some Class')).toEqual([]);
  });
});

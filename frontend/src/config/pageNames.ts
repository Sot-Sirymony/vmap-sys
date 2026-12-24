import { matchPath } from 'react-router';

/**
 * V101 (FR-101-01 to FR-101-03): the browser name of every page, as the English
 * text that tr() translates. A page in the menu has its menu name
 * (pageNames.test.ts compares the two), and every route of App.tsx must be
 * listed here (BR-101-2).
 *
 * BR-101-1: the browser keeps names in its history, so a name says which page
 * it is and never what someone wrote in it. Only the pages marked `ownTitle`
 * may show a title: a dream, goal, step or task (D-101-2). Partners,
 * participants, reviews and saved or shared reports always show the plain name.
 */
export type PageName = {
  path: string;
  /** English; may hold a part of the address, such as {moduleNumber}. */
  name: string;
  /** The page may use the title of its dream, goal, step or task instead (usePageTitle). */
  ownTitle?: boolean;
  /** Addresses with the same group are tabs inside one page: the focus stays on the tab (FR-101-06). */
  group?: string;
};

export const PRODUCT_NAME = 'Vision Map';

/** Where two paths fit an address, the first in the list names it. */
export const pageNames: PageName[] = [
  // Before sign-in, and pages opened from a link.
  { path: '/login', name: 'Sign in' },
  { path: '/register', name: 'Create your account' },
  { path: '/forgot-password', name: 'Reset your password' },
  { path: '/reset-password', name: 'Choose a new password' },
  { path: '/invitation', name: 'Accept your invitation' },
  { path: '/oauth/google', name: 'Sign in with Google' },
  { path: '/oauth/google/callback', name: 'Finishing Google sign-in' },
  { path: '/oauth/google/error', name: 'Google sign-in did not work' },
  { path: '/oauth/google/link', name: 'Link your accounts' },
  { path: '/sign-in/two-factor', name: 'Enter your sign-in code' },
  { path: '/sign-in/email', name: 'Sign in by email' },
  { path: '/sign-in/email/link', name: 'Finishing email sign-in' },
  { path: '/sign-in/email/first', name: 'First email sign-in' },
  { path: '/shared/:token', name: 'Shared plan' },
  { path: '/shared-report/:token', name: 'Shared report' },
  { path: '/reminder', name: 'Reminder' },
  { path: '/connect', name: 'Connect Claude' },
  { path: '/connect/claude', name: 'Use VMS in Claude' },
  // Home and the plan.
  { path: '/', name: 'Dashboard' },
  { path: '/today', name: 'Today' },
  { path: '/tasks', name: 'Tasks' },
  { path: '/tasks/:recordId', name: 'Task', ownTitle: true },
  { path: '/vision-areas', name: 'Vision Areas' },
  { path: '/dreams', name: 'Dreams' },
  { path: '/dreams/:dreamId', name: 'Dream', ownTitle: true },
  { path: '/dreams/:dreamId/build', name: 'Plan builder' },
  { path: '/goals', name: 'Goals' },
  { path: '/goals/:recordId', name: 'Goal', ownTitle: true },
  { path: '/steps', name: 'Steps' },
  { path: '/steps/undated', name: 'Steps with no date' },
  { path: '/steps/:recordId', name: 'Step', ownTitle: true },
  { path: '/vision-map', name: 'Vision Map' },
  { path: '/vision-map/timeline', name: 'Timeline' },
  { path: '/vision-map/report', name: 'Management Report' },
  { path: '/vision-map/reports', name: 'Reports' },
  { path: '/vision-map/reports/:id', name: 'Report' },
  { path: '/build-my-plan', name: 'Build my plan' },
  { path: '/plan', name: 'Plan checklist' },
  { path: '/plan/new', name: 'New dream with the coach' },
  // Get unstuck.
  { path: '/obstacles', name: 'Obstacles' },
  { path: '/who-can-help', name: 'Who can help', group: 'who-can-help' },
  { path: '/partners', name: 'People who can help', group: 'who-can-help' },
  { path: '/partners/:partnerId', name: 'Partner' },
  { path: '/helpers', name: 'Resources that can help', group: 'who-can-help' },
  { path: '/helpers/:category', name: 'Resources that can help', group: 'who-can-help' },
  { path: '/communication', name: 'Requests' },
  // Look back. The kind of review is in the address: /reviews?type=WEEKLY.
  { path: '/reviews', name: 'Reviews' },
  { path: '/reviews/history', name: 'Past reviews' },
  { path: '/streamline', name: 'Streamline' },
  { path: '/streamline/new', name: 'New Streamline review' },
  { path: '/streamline/:id', name: 'Streamline review' },
  { path: '/insights', name: 'Insights' },
  { path: '/journal', name: 'Journal' },
  // The three frameworks.
  { path: '/daily-log', name: 'Daily Log' },
  { path: '/verses', name: 'Verse Library' },
  { path: '/character-log', name: 'Character Log' },
  { path: '/relationship-log', name: 'Relationship Log' },
  { path: '/profile-assessment', name: 'Profile Assessment' },
  { path: '/modules', name: 'Session Path' },
  { path: '/modules/:moduleNumber', name: 'Module {moduleNumber}' },
  { path: '/strengths', name: 'Strengths & gaps' },
  { path: '/setbacks', name: 'Setbacks & Attempts' },
  { path: '/work-style', name: 'Work Style' },
  { path: '/assessment', name: 'Chain Assessment' },
  { path: '/chain-plans', name: 'Chain Plans' },
  { path: '/criticism-log', name: 'Criticism Log' },
  { path: '/passion-check', name: 'Passion Check' },
  // Coaching. A participant is never named.
  { path: '/coach', name: 'Coaching' },
  { path: '/coach/participants/:userId', name: 'Participant' },
  { path: '/coach/participants/:userId/reports/:reportId', name: 'Report of a participant' },
  { path: '/coach/participants/:userId/streamline/:reviewId', name: 'Streamline review of a participant' },
  { path: '/dream-coach', name: 'Dream Coach' },
  // Settings and admin.
  { path: '/import-export', name: 'Import / Export' },
  { path: '/issue-reports', name: 'Issue Reports' },
  { path: '/settings/account', name: 'Account' },
  { path: '/settings/security', name: 'Security' },
  { path: '/settings/appearance', name: 'Appearance' },
  { path: '/settings/module-content', name: 'Module content' },
  { path: '/settings/interface-text', name: 'Interface text' },
  { path: '/settings/cohorts', name: 'Cohorts' },
  { path: '/settings/security-log', name: 'Security log' },
  { path: '/settings/growth-metrics', name: 'Growth metrics' },
  { path: '/settings/users', name: 'Users' },
  { path: '/settings/roles', name: 'Roles' },
  { path: '/settings/security-access', name: 'Security access' },
  { path: '/settings/two-factor', name: 'Two-step sign-in' },
  { path: '/settings/ai', name: 'AI settings' },
  // Any other address.
  { path: '*', name: 'Page not found' },
];

const REVIEW_NAMES: Record<string, string> = { WEEKLY: 'Weekly Review', MONTHLY: 'Monthly Review' };

export type OpenPage = PageName & { params: Record<string, string> };

/** The entry for an address. The last entry fits every address, so there always is one. */
export function pageFor(pathname: string, search = ''): OpenPage {
  for (const page of pageNames) {
    const match = matchPath(page.path, pathname);
    if (match) {
      const review = page.path === '/reviews' ? REVIEW_NAMES[new URLSearchParams(search).get('type') ?? ''] : undefined;
      return { ...page, name: review ?? page.name, params: match.params as Record<string, string> };
    }
  }
  return { ...pageNames[pageNames.length - 1], params: {} };
}

/** Two addresses with the same key are the same page: only a filter, a tab or a search word differs (FR-101-06). */
export function pageKey(pathname: string, search = ''): string {
  const page = pageFor(pathname, search);
  // "/goals/" and "/goals" are one page.
  const path = pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname;
  return page.group ?? `${path} ${page.name}`;
}

const MAX_TITLE = 60;

/** FR-101-02: at most 60 letters. Counted as people see them, so a Khmer letter is not cut from its signs. */
export function shortTitle(title: string): string {
  const text = title.trim().replace(/\s+/g, ' ');
  // Firefox before version 125 has no Segmenter.
  const letters = typeof Intl.Segmenter === 'function'
    ? Array.from(new Intl.Segmenter().segment(text), (part) => part.segment)
    : Array.from(text);
  return letters.length > MAX_TITLE ? `${letters.slice(0, MAX_TITLE).join('').trimEnd()}…` : text;
}

/** "Tasks | Vision Map"; the Vision Map itself is not named twice. */
export function browserName(name: string): string {
  return name === PRODUCT_NAME ? PRODUCT_NAME : `${name} | ${PRODUCT_NAME}`;
}

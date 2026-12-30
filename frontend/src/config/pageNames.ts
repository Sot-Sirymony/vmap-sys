import { matchPath } from 'react-router';

/**
 * V101 (FR-101-01 to FR-101-03): the browser name of every page, as the English
 * text that tr() translates. A page in the menu has its menu name
 * (pageNames.test.ts compares the two), and every route of App.tsx must be
 * listed here (BR-101-2).
 *
 * BR-101-1: the browser keeps names in its history, so a name says which page
 * it is and never what someone wrote in it. Only the pages in OWN_TITLE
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

/** The pages that show the title of their dream, goal, step or task. No other page may be added (BR-101-1). */
const OWN_TITLE = ['/dreams/:dreamId', '/goals/:recordId', '/steps/:recordId', '/tasks/:recordId'];

/** The sections of Who can help, and the old addresses of its categories. */
const WHO_CAN_HELP = ['/who-can-help', '/partners', '/helpers', '/helpers/:category'];

/** The name for each path of App.tsx. Where two paths fit an address, the first one names it. */
const NAMES = {
  // Before sign-in, and pages opened from a link.
  '/login': 'Sign in',
  '/register': 'Create your account',
  '/forgot-password': 'Reset your password',
  '/reset-password': 'Choose a new password',
  '/invitation': 'Accept your invitation',
  '/oauth/google': 'Sign in with Google',
  '/oauth/google/callback': 'Finishing Google sign-in',
  '/oauth/google/error': 'Google sign-in did not work',
  '/oauth/google/link': 'Link your accounts',
  '/sign-in/two-factor': 'Enter your sign-in code',
  '/sign-in/email': 'Sign in by email',
  '/sign-in/email/link': 'Finishing email sign-in',
  '/sign-in/email/first': 'First email sign-in',
  '/shared/:token': 'Shared plan',
  '/shared-report/:token': 'Shared report',
  '/reminder': 'Reminder',
  '/connect': 'Connect Claude',
  '/connect/claude': 'Use VMS in Claude',
  // Home and the plan.
  '/': 'Dashboard',
  '/dashboard': 'Dashboard',
  '/today': 'Today',
  '/tasks': 'Tasks',
  '/tasks/:recordId': 'Task',
  '/vision-areas': 'Vision Areas',
  '/my-situation': 'My situation',
  '/dreams': 'Dreams',
  '/dreams/:dreamId': 'Dream',
  '/dreams/:dreamId/build': 'Plan builder',
  '/goals': 'Goals',
  '/goals/:recordId': 'Goal',
  '/steps': 'Steps',
  '/steps/undated': 'Items with no date',
  '/steps/:recordId': 'Step',
  '/vision-map': 'Vision Map',
  '/vision-map/timeline': 'Timeline',
  '/vision-map/roadmap': 'Roadmap',
  '/vision-map/report': 'Management Report',
  '/reports': 'Reports',
  '/vision-map/reports': 'Reports',
  '/vision-map/reports/:id': 'Report',
  '/build-my-plan': 'Build my plan',
  '/plan': 'Plan checklist',
  '/plan/new': 'Start a dream',
  // Get unstuck.
  '/obstacles': 'Obstacles',
  '/who-can-help': 'Who can help',
  '/partners': 'People who can help',
  '/partners/:partnerId': 'Person',
  '/helpers': 'Resources that can help',
  '/helpers/:category': 'Resources that can help',
  '/communication': 'Requests',
  // Look back. The kind of review is in the address: /reviews?type=WEEKLY.
  '/reviews': 'Reviews',
  '/reviews/history': 'Past reviews',
  '/reviews/:reviewId': 'Review',
  '/streamline': 'Streamline',
  '/streamline/new': 'New Streamline review',
  '/streamline/:id': 'Streamline review',
  '/insights': 'Insights',
  '/journal': 'Journal',
  // The three frameworks.
  '/daily-log': 'Daily Log',
  '/verses': 'Verse Library',
  '/character-log': 'Character Log',
  '/relationship-log': 'Relationship Log',
  '/profile-assessment': 'Profile Assessment',
  '/modules': 'Session Path',
  '/modules/:moduleNumber': 'Module {moduleNumber}',
  '/strengths': 'Strengths & gaps',
  '/setbacks': 'Setbacks & Attempts',
  '/work-style': 'Work Style',
  '/assessment': 'Chain Assessment',
  '/chain-plans': 'Chain Plans',
  '/criticism-log': 'Criticism Log',
  '/passion-check': 'Passion Check',
  // Coaching. A participant is never named.
  '/coach': 'Coaching',
  '/coach/participants/:userId': 'Participant',
  '/coach/participants/:userId/reports/:reportId': 'Report of a participant',
  '/coach/participants/:userId/streamline/:reviewId': 'Streamline review of a participant',
  '/dream-coach': 'Assistant',
  // Settings and admin.
  '/import-export': 'Import / Export',
  '/shared-by-me': 'Shared by me',
  '/issue-reports': 'Issue Reports',
  '/settings/account': 'Account',
  '/settings/security': 'Security',
  '/settings/appearance': 'Appearance',
  '/settings/module-content': 'Module content',
  '/settings/interface-text': 'Interface text',
  '/settings/cohorts': 'Cohorts',
  '/settings/security-log': 'Security log',
  '/settings/growth-metrics': 'Growth metrics',
  '/settings/users': 'Users',
  '/settings/roles': 'Roles',
  '/settings/security-access': 'Security access',
  '/settings/two-factor': 'Two-step sign-in',
  '/settings/ai': 'AI settings',
  '/settings/bible': 'Bible settings',
  // Any other address.
  '*': 'Page not found',
};

export const pageNames: PageName[] = Object.entries(NAMES).map(([path, name]) => ({
  path, name, ownTitle: OWN_TITLE.includes(path), group: WHO_CAN_HELP.includes(path) ? 'who-can-help' : undefined,
}));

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

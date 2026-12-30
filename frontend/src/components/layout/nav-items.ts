import type { AuthUser } from '../../types/auth';
import { can, type Permission } from '../../utils/permissions';
import { Bug, ChartGantt, FileBarChart, FileSpreadsheet, KeyRound, LockKeyhole, Palette, Share2, ShieldAlert, Sparkles, UserCog, UserRoundCog, ShieldUser, Users, UsersRound, type LucideIcon, FolderClock, ShieldCheck, Sprout, Waypoints, BookOpen } from 'lucide-react';
import { tr } from '../../i18n/translate';
import {
  BuildPlanIcon, ChainAssessmentIcon, ChainPlansIcon, CharacterIcon, ChecklistIcon, CoachIcon, CriticismIcon, DailyLogIcon,
  DashboardIcon, DreamsIcon, GoalsIcon, HelpersIcon, InsightsIcon, JournalIcon, MonthlyReviewIcon, MyPlanIcon, MySituationIcon, ObstaclesIcon,
  PartnersIcon, PassionIcon, ProfileIcon, RelationshipIcon, RequestsIcon, SessionPathIcon, SetbacksIcon, StepsIcon,
  StreamlineIcon, StrengthsIcon, TasksIcon, TodayIcon, VersesIcon, VisionAreasIcon, VisionMapIcon, WeeklyReviewIcon,
  WorkStyleIcon,
} from '../common/concept-icons';

/** V77 (FR-77-14, D-77-5): the attention count a link shows. */
export type NavSignal = 'today' | 'obstacles' | 'requests' | 'weeklyReview' | 'monthlyReview' | 'coaching';

export type NavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  /** V23 (UM-FR-05): shown only with this permission (V24: or any one of these); everyone sees an item without it. */
  permission?: Permission | Permission[];
  /** V77 (FR-77-14): the signal shown beside this link. */
  signal?: NavSignal;
};

export type NavGroup = {
  /** V37: a stable key, used to remember which groups are open. */
  id: string;
  label: string;
  items: NavItem[];
  /** V66 (D-66-9): links shown at the top with no heading, always open. */
  flat?: boolean;
  /** V77 (FR-77-04, D-77-10): the framework's full name, for a short heading's tooltip. */
  fullLabel?: string;
  /** V77 (FR-77-24): the group's one icon on the collapsed rail. */
  icon?: LucideIcon;
};

/**
 * Which nav destination a path belongs to. A dream tree at /dreams/:id is
 * reached from the Vision Map overview and renders the map, so the map stays
 * the highlighted destination — /dreams itself is still the Dreams list.
 * Shared by the sidebar and the mobile bottom nav so they can never disagree.
 */
/**
 * The one destination to highlight: the longest item path the current path
 * starts with, so /vision-map/timeline lights Timeline, not Vision Map too.
 */
export function activeNavTo(pathname: string, items: NavItem[], search = ''): string | null {
  let best: string | null = null;
  let bestScore = -1;
  for (const item of items) {
    const [path, query] = item.to.split('?');
    const matches = path === '/' ? pathname === '/' : pathname.startsWith(path);
    if (!matches) continue;
    // V66 (D-66-9): /reviews?type=WEEKLY and ?type=MONTHLY share a path; the one whose query is in the
    // address wins, and with no query the first of them is the destination.
    const queryMatches = query !== undefined && new URLSearchParams(search).toString().includes(query);
    const score = path.length * 2 + (queryMatches ? 1 : 0);
    if (score > bestScore) {
      best = item.to;
      bestScore = score;
    }
  }
  return best;
}

/** V99 (FR-99-26, S-2): the guide and the plan builder are both Build my plan. */
export const isPlanBuilderPath = (pathname: string) => pathname === '/plan/new' || /^\/dreams\/\d+\/build$/.test(pathname);

export function navPathname(pathname: string): string {
  if (isPlanBuilderPath(pathname)) {
    return '/build-my-plan';
  }
  if (/^\/modules\/\d+/.test(pathname)) {
    return '/modules';
  }
  // V80 (FR-80-13): People and Resources light Who can help.
  if (/^\/(partners|helpers)(\/|$)/.test(pathname)) {
    return '/who-can-help';
  }
  return /^\/dreams\/\d+/.test(pathname) ? '/vision-map' : pathname;
}

// V77 (D-77-1 Option A, FR-77-01; amends V66 D-66-9): Home, then the plan, getting unstuck and looking
// back, then the three frameworks of the method with short headings, then Coaching and Admin.
// Pages, routes and permissions are unchanged.
export const navGroups: NavGroup[] = [
  {
    id: 'home',
    label: tr('Home'),
    flat: true,
    items: [
      { to: '/today', label: tr('Today'), icon: TodayIcon, signal: 'today' },
      // D-77-2: Tasks sits beside Today; "(diligence)" stays on the Daily Log page only.
      { to: '/tasks', label: tr('Tasks'), icon: TasksIcon },
      { to: '/', label: tr('Dashboard'), icon: DashboardIcon },
    ],
  },
  {
    id: 'plan',
    label: tr('My plan'),
    icon: MyPlanIcon,
    items: [
      // V134 (D-134-8): what a person has today comes before the plan.
      { to: '/my-situation', label: tr('My situation'), icon: MySituationIcon },
      { to: '/vision-areas', label: tr('Vision Areas'), icon: VisionAreasIcon },
      { to: '/dreams', label: tr('Dreams'), icon: DreamsIcon },
      { to: '/goals', label: tr('Goals'), icon: GoalsIcon },
      { to: '/steps', label: tr('Steps'), icon: StepsIcon },
      // V37 (D-37-3): Timeline, Management Report and Reports are tabs on this page.
      { to: '/vision-map', label: tr('Vision Map'), icon: VisionMapIcon },
      { to: '/build-my-plan', label: tr('Build my plan'), icon: BuildPlanIcon },
      { to: '/plan', label: tr('Plan checklist'), icon: ChecklistIcon },
    ],
  },
  {
    id: 'unstuck',
    label: tr('Get unstuck'),
    icon: HelpersIcon,
    items: [
      { to: '/obstacles', label: tr('Obstacles'), icon: ObstaclesIcon, signal: 'obstacles' },
      // V80 (D-80-5, FR-80-11): people and resources on one page; /partners and /helpers are its sections.
      { to: '/who-can-help', label: tr('Who can help'), icon: PartnersIcon },
      { to: '/communication', label: tr('Requests'), icon: RequestsIcon, signal: 'requests' },
    ],
  },
  {
    id: 'back',
    label: tr('Look back'),
    icon: SetbacksIcon,
    items: [
      { to: '/reviews?type=WEEKLY', label: tr('Weekly Review'), icon: WeeklyReviewIcon, signal: 'weeklyReview' },
      { to: '/reviews?type=MONTHLY', label: tr('Monthly Review'), icon: MonthlyReviewIcon, signal: 'monthlyReview' },
      { to: '/streamline', label: tr('Streamline'), icon: StreamlineIcon },
      { to: '/insights', label: tr('Insights'), icon: InsightsIcon },
      { to: '/journal', label: tr('Journal'), icon: JournalIcon },
    ],
  },
  {
    id: 'wisdom',
    label: tr('Wisdom'),
    fullLabel: tr('Wisdom-based management'),
    icon: DailyLogIcon,
    items: [
      { to: '/daily-log', label: tr('Daily Log'), icon: DailyLogIcon },
      { to: '/verses', label: tr('Verse Library'), icon: VersesIcon },
      { to: '/character-log', label: tr('Character Log'), icon: CharacterIcon },
      { to: '/relationship-log', label: tr('Relationship Log'), icon: RelationshipIcon },
    ],
  },
  {
    id: 'achiever',
    label: tr('Super-achiever'),
    fullLabel: tr('Super-achiever management'),
    icon: SessionPathIcon,
    items: [
      { to: '/profile-assessment', label: tr('Profile Assessment'), icon: ProfileIcon },
      { to: '/modules', label: tr('Session Path'), icon: SessionPathIcon },
      // V8.1 FR-79 to FR-84, V66 GS-FR-20: what I bring, what I lack, and gaps by goal.
      { to: '/strengths', label: tr('Strengths & gaps'), icon: StrengthsIcon },
      { to: '/setbacks', label: tr('Setbacks & Attempts'), icon: SetbacksIcon },
      { to: '/work-style', label: tr('Work Style'), icon: WorkStyleIcon },
    ],
  },
  {
    id: 'conversion',
    label: tr('Dream conversion'),
    fullLabel: tr('Dream conversion system'),
    icon: ChainAssessmentIcon,
    items: [
      { to: '/assessment', label: tr('Chain Assessment'), icon: ChainAssessmentIcon },
      { to: '/chain-plans', label: tr('Chain Plans'), icon: ChainPlansIcon },
      { to: '/criticism-log', label: tr('Criticism Log'), icon: CriticismIcon },
      { to: '/passion-check', label: tr('Passion Check'), icon: PassionIcon },
    ],
  },
  {
    // V77 (FR-77-02): coaches' daily work, out of Admin. V9: the coach workspace and cohort management.
    id: 'coaching',
    label: tr('Coaching'),
    flat: true,
    items: [{ to: '/coach', label: tr('Coaching'), icon: Users, permission: 'COACH_COHORTS', signal: 'coaching' }],
  },
  {
    // V37 (D-37-1, BR-37-2): shown only with a permission, as before (V23 UM-FR-05).
    id: 'admin',
    label: tr('Admin'),
    icon: ShieldUser,
    items: [
      // V23 (UM-FR-17, UM-FR-08): accounts and roles.
      { to: '/settings/users', label: tr('Users'), icon: UserRoundCog, permission: 'VIEW_USERS' },
      { to: '/settings/roles', label: tr('Roles'), icon: ShieldUser, permission: 'MANAGE_ROLES' },
      // V24 (D-24-2): Admins change sign-in methods; roles with "View security log" read them.
      { to: '/settings/security-access', label: tr('Security access'), icon: LockKeyhole, permission: ['MANAGE_ROLES', 'VIEW_SECURITY_LOG'] },
      { to: '/settings/cohorts', label: tr('Cohorts'), icon: UsersRound, permission: 'MANAGE_COHORTS' },
      { to: '/settings/ai', label: tr('AI settings'), icon: Sparkles, permission: 'MANAGE_AI_SETTINGS' },
      // V140 (FR-140-01): the YouVersion key.
      { to: '/settings/bible', label: tr('Bible settings'), icon: BookOpen, permission: 'MANAGE_AI_SETTINGS' },
      // V10 (SEC-09-05): the read-only security log.
      { to: '/settings/security-log', label: tr('Security log'), icon: ShieldAlert, permission: 'VIEW_SECURITY_LOG' },
      // V67 (GW-FR-14): the growth objectives as anonymous figures.
      { to: '/settings/growth-metrics', label: tr('Growth metrics'), icon: Sprout, permission: 'VIEW_GROWTH_METRICS' },
      // V21 (TF-FR-36): who uses two-step sign-in, and resets.
      { to: '/settings/two-factor', label: tr('Two-step sign-in'), icon: ShieldCheck, permission: 'RESET_TWO_FACTOR' },
    ],
  },
];

/** V77 (FR-77-05, D-77-3): the folding groups a new user sees open. */
export const DEFAULT_OPEN_GROUPS = ['plan'];

/** V77 (FR-77-07): groups that can be hidden, and links that never can (Today). */
export const UNHIDEABLE_LINKS = ['/today'];

/** V37 (D-37-3): the tabs shared by the Vision Map pages. */
export const visionMapTabs: NavItem[] = [
  { to: '/vision-map', label: tr('Map'), icon: VisionMapIcon },
  // V16 (TL-FR-05): every dream on one calendar.
  { to: '/vision-map/timeline', label: tr('Timeline'), icon: ChartGantt },
  // V128 (FR-128-01): the path of one dream.
  { to: '/vision-map/roadmap', label: tr('Roadmap'), icon: Waypoints },
  // V18 (MR-FR-01): plan health and documents to share.
  { to: '/vision-map/report', label: tr('Management Report'), icon: FileBarChart },
  // V19 (RM-FR-17): reports saved from it, draft and final.
  { to: '/vision-map/reports', label: tr('Reports'), icon: FolderClock },
];

/** V37 (D-37-4): the account menu at the foot of the sidebar, before Log out. */
export const accountMenuItems: NavItem[] = [
  { to: '/settings/account', label: tr('Account'), icon: UserCog },
  { to: '/settings/security', label: tr('Security'), icon: KeyRound },
  { to: '/settings/appearance', label: tr('Appearance'), icon: Palette },
  { to: '/import-export', label: tr('Import / Export'), icon: FileSpreadsheet },
  // V108 (FR-108-16, D-108-5): every link and report the person shares.
  { to: '/shared-by-me', label: tr('Shared by me'), icon: Share2 },
  { to: '/issue-reports', label: tr('Issue Reports'), icon: Bug },
];

/** V37 (D-37-5), V113 (FR-113-16): the Assistant, a quiet row at the end of Home in the sidebar. */
export const coachItem: NavItem = { to: '/dream-coach', label: tr('Assistant'), icon: CoachIcon };

/** The group a path belongs to, so the sidebar can keep it unfolded (BR-37-3). */
export function groupIdFor(pathname: string, groups: NavGroup[], search = ''): string | null {
  const to = activeNavTo(navPathname(pathname), groups.flatMap((group) => group.items), search);
  return groups.find((group) => group.items.some((item) => item.to === to))?.id ?? null;
}

/** Whether this person may see the item: no permission named, or the one (V24: any one of those) named. */
export function canSeeNavItem(user: AuthUser | null | undefined, item: NavItem): boolean {
  if (!item.permission) return true;
  return Array.isArray(item.permission) ? item.permission.some((one) => can(user, one)) : can(user, item.permission);
}

/** V77 (FR-77-12): the user's sidebar choices; ids the sidebar no longer knows are ignored. */
export type SidebarChoices = {
  hiddenGroups: string[]; hiddenLinks: string[]; pinned: string[]; signalsOff: string[];
  /** V98 (FR-98-30): not a choice; the account was made before V77 changed the order. */
  knewOldOrder?: boolean;
};

export const NO_CHOICES: SidebarChoices = { hiddenGroups: [], hiddenLinks: [], pinned: [], signalsOff: [] };

/** V80 (D-80-5): the Helpers and Partners links became Who can help; saved pins and hidden links follow. */
const RENAMED_LINKS: Record<string, string> = { '/helpers': '/who-can-help', '/partners': '/who-can-help' };

function currentLink(to: string): string {
  return RENAMED_LINKS[to] ?? to;
}

/** The pinned links by the addresses of today, each once. */
export function currentPins(choices: SidebarChoices): string[] {
  return [...new Set(choices.pinned.map(currentLink))];
}

/**
 * The nav groups this person may see (V23: by permission, not role name).
 * V77 (FR-77-08, FR-77-09): hidden groups and links are left out, except the
 * current page's link (BR-77-02); pinned links lead Home, in the order pinned,
 * and are not repeated in their group. Admin links ignore the choices (BR-77-04).
 */
export function navGroupsFor(user: AuthUser | null | undefined, hideWisdom = false, choices: SidebarChoices = NO_CHOICES,
  currentTo: string | null = null): NavGroup[] {
  const visible = navGroups
    // V67 (GW-FR-15): Hide the wisdom tools hides the whole group; its pages still open by address.
    .filter((group) => !(hideWisdom && group.id === 'wisdom'))
    .filter((group) => group.id === 'admin' || !choices.hiddenGroups.includes(group.id))
    .map((group) => ({ ...group, items: group.items.filter((item) => canSeeNavItem(user, item)) }));
  const everyItem = visible.flatMap((group) => group.items);
  const pins = currentPins(choices)
    .map((to) => everyItem.find((item) => item.to === to))
    .filter((item): item is NavItem => Boolean(item))
    .slice(0, 5);
  const pinned = new Set(pins.map((item) => item.to));
  const keep = (group: NavGroup, item: NavItem) => group.id === 'admin' || item.to === currentTo
    || UNHIDEABLE_LINKS.includes(item.to) || !choices.hiddenLinks.map(currentLink).includes(item.to);
  return visible
    .map((group) => {
      const items = group.items.filter((item) => !pinned.has(item.to) && keep(group, item));
      return { ...group, items: group.id === 'home' ? [...pins, ...items] : items };
    })
    // V37 (D-37-1): a group with nothing this person may see is not shown.
    .filter((group) => group.items.length > 0);
}

/** V77 (FR-77-09): how many links the user's choices hide from the sidebar. */
export function hiddenLinkCount(user: AuthUser | null | undefined, hideWisdom: boolean, choices: SidebarChoices): number {
  const all = navGroupsFor(user, false).flatMap((group) => group.items).length;
  const shown = navGroupsFor(user, hideWisdom, choices).flatMap((group) => group.items).length;
  return Math.max(0, all - shown);
}

/**
 * Every destination, wherever it lives (V37 D-37-6, BR-37-1): the sidebar
 * groups, the Vision Map tabs, the account menu and the coach. The header's
 * page title and the command palette read this, so no page is lost by moving.
 * The Map tab is the Vision Map link itself, so it is not listed twice.
 */
export const navItems: NavItem[] = [
  ...navGroups.flatMap((group) => group.items),
  ...visionMapTabs.filter((tab) => tab.to !== '/vision-map'),
  ...accountMenuItems,
  coachItem,
];

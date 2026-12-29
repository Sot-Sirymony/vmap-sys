import { describe, expect, it } from 'vitest';
import {
  NO_CHOICES, accountMenuItems, activeNavTo, coachItem, groupIdFor, hiddenLinkCount, navGroupsFor, navItems, visionMapTabs, navPathname } from './nav-items';

const user = (role: string, permissions?: string[]) => ({ id: 1, fullName: 'T', email: 't@example.com', role, permissions });
const paths = (who?: ReturnType<typeof user>) => navGroupsFor(who).flatMap((group) => group.items.map((item) => item.to));

describe('navGroupsFor', () => {
  it('shows coaching to coaches and admins, and cohorts to admins only (built-in roles, V9)', () => {
    expect(paths(user('USER'))).not.toContain('/coach');
    expect(paths(undefined)).not.toContain('/coach');
    expect(paths(user('COACH'))).toContain('/coach');
    expect(paths(user('COACH'))).not.toContain('/settings/cohorts');
    expect(paths(user('ADMIN'))).toEqual(expect.arrayContaining(['/coach', '/settings/cohorts']));
  });

  it('follows the permissions the server sent, not the role name (V23 UM-FR-05)', () => {
    const coachWithLog = user('COACH', ['USE_OWN_PLAN', 'COACH_COHORTS', 'VIEW_SECURITY_LOG']);
    expect(paths(coachWithLog)).toEqual(expect.arrayContaining(['/coach', '/settings/security-log']));
    expect(paths(coachWithLog)).not.toContain('/settings/cohorts');
    expect(paths(user('ADMIN', ['USE_OWN_PLAN']))).not.toContain('/settings/cohorts');
  });

  it('groups pages by the method and leaves out a group with nothing to show (V66 D-66-9, V37 D-37-1)', () => {
    expect(navGroupsFor(user('USER')).map((group) => group.id))
      .toEqual(['home', 'plan', 'unstuck', 'back', 'wisdom', 'achiever', 'conversion']);
    expect(navGroupsFor(user('COACH')).map((group) => group.id)).toContain('coaching');
    const usersOnly = navGroupsFor(user('COACH', ['USE_OWN_PLAN', 'VIEW_USERS']));
    expect(usersOnly.find((group) => group.id === 'admin')?.items.map((item) => item.to)).toEqual(['/settings/users']);
  });
});

describe('every destination (V37 D-37-6, BR-37-1)', () => {
  it('has the Option A groups of BRD 77, everyday work first (V77 FR-77-01, FR-77-02)', () => {
    const groups = navGroupsFor(user('USER'));
    const labels = (id: string) => groups.find((group) => group.id === id)?.items.map((item) => item.label);
    expect(labels('home')).toEqual(['Today', 'Tasks', 'Dashboard']);
    expect(labels('plan')).toEqual(['My situation', 'Vision Areas', 'Dreams', 'Goals', 'Steps', 'Vision Map', 'Build my plan', 'Plan checklist']);
    // V80 (D-80-5, AC-80-07): three links.
    expect(labels('unstuck')).toEqual(['Obstacles', 'Who can help', 'Requests']);
    expect(labels('back')).toEqual(['Weekly Review', 'Monthly Review', 'Streamline', 'Insights', 'Journal']);
    expect(labels('wisdom')).toEqual(['Daily Log', 'Verse Library', 'Character Log', 'Relationship Log']);
    expect(labels('achiever')).toEqual(['Profile Assessment', 'Session Path', 'Strengths & gaps', 'Setbacks & Attempts', 'Work Style']);
    expect(labels('conversion')).toEqual(['Chain Assessment', 'Chain Plans', 'Criticism Log', 'Passion Check']);
    expect(groups.flatMap((group) => group.items)).toHaveLength(32);
    expect(groupIdFor('/helpers', groups)).toBe('unstuck');
    expect(groupIdFor('/partners/7', groups)).toBe('unstuck');
  });

  it('keeps every page of the old sidebar reachable (V77 FR-77-06)', () => {
    const now = paths(user('USER'));
    for (const to of ['/today', '/', '/reviews?type=WEEKLY', '/reviews?type=MONTHLY', '/daily-log', '/tasks', '/verses', '/character-log',
      '/relationship-log', '/profile-assessment', '/modules', '/strengths', '/communication', '/setbacks', '/dreams', '/steps',
      '/assessment', '/chain-plans', '/criticism-log', '/passion-check', '/vision-areas', '/vision-map', '/plan', '/build-my-plan',
      // V80 (FR-80-13): /helpers and /partners are the two sections of Who can help.
      '/goals', '/obstacles', '/who-can-help', '/streamline', '/insights', '/work-style', '/journal']) {
      expect(now).toContain(to);
    }
  });

  it('moves saved Helpers and Partners pins and hidden links to Who can help (V80 D-80-5)', () => {
    const choices = { ...NO_CHOICES, pinned: ['/helpers', '/partners', '/goals'], hiddenLinks: [] };
    const home = navGroupsFor(user('USER'), false, choices).find((group) => group.id === 'home');
    expect(home?.items.map((item) => item.to)).toEqual(['/who-can-help', '/goals', '/today', '/tasks', '/']);
    const hidden = navGroupsFor(user('USER'), false, { ...NO_CHOICES, hiddenLinks: ['/partners'] });
    expect(hidden.find((group) => group.id === 'unstuck')?.items.map((item) => item.to)).toEqual(['/obstacles', '/communication']);
  });

  it('pins up to five links to the top of Home and hides what the person chose (V77 FR-77-08, FR-77-09)', () => {
    const choices = { ...NO_CHOICES, pinned: ['/goals', '/journal'], hiddenLinks: ['/insights', '/today'], hiddenGroups: ['conversion', 'admin'] };
    const groups = navGroupsFor(user('ADMIN'), false, choices);
    const labels = (id: string) => groups.find((group) => group.id === id)?.items.map((item) => item.label);
    expect(labels('home')).toEqual(['Goals', 'Journal', 'Today', 'Tasks', 'Dashboard']);
    expect(labels('plan')).not.toContain('Goals');
    expect(labels('back')).toEqual(['Weekly Review', 'Monthly Review', 'Streamline']);
    expect(groups.map((group) => group.id)).not.toContain('conversion');
    // Admin never hides (BR-77-04).
    expect(groups.map((group) => group.id)).toContain('admin');
    // The current page always shows (BR-77-02).
    expect(navGroupsFor(user('USER'), false, choices, '/insights').find((group) => group.id === 'back')?.items.map((item) => item.to))
      .toContain('/insights');
    expect(hiddenLinkCount(user('USER'), false, choices)).toBe(5);
    expect(hiddenLinkCount(user('USER'), false, NO_CHOICES)).toBe(0);
  });

  it('tells the weekly review from the monthly one by the address (V66 D-66-9)', () => {
    const groups = navGroupsFor(user('USER'));
    const items = groups.flatMap((group) => group.items);
    expect(activeNavTo('/reviews', items, '?type=MONTHLY')).toBe('/reviews?type=MONTHLY');
    expect(activeNavTo('/reviews', items, '?type=WEEKLY&week=2026-12-14')).toBe('/reviews?type=WEEKLY');
    expect(activeNavTo('/reviews', items, '')).toBe('/reviews?type=WEEKLY');
    expect(groupIdFor('/reviews', groups, '?type=MONTHLY')).toBe('back');
  });

  it('lists the sidebar, the Vision Map tabs, the account menu and the coach once each', () => {
    const all = navItems.map((item) => item.to);
    for (const to of [...visionMapTabs, ...accountMenuItems, coachItem].map((item) => item.to)) {
      expect(all).toContain(to);
    }
    expect(new Set(all).size).toBe(all.length);
    // Every page of the old sidebar is still reachable.
    for (const to of ['/vision-map/timeline', '/vision-map/report', '/vision-map/reports', '/settings/appearance', '/settings/security',
      '/settings/account', '/import-export', '/issue-reports', '/dream-coach', '/journal', '/work-style', '/insights']) {
      expect(all).toContain(to);
    }
  });

  it('finds the group of a page, including the Vision Map tabs and a dream tree', () => {
    const groups = navGroupsFor(user('USER'));
    expect(groupIdFor('/tasks', groups)).toBe('home');
    expect(groupIdFor('/vision-map/report', groups)).toBe('plan');
    expect(groupIdFor('/dreams/4', groups)).toBe('plan');
    // V99 (S-2): the guide and the plan builder are both Build my plan.
    expect(navPathname('/plan/new')).toBe('/build-my-plan');
    expect(navPathname('/dreams/4/build')).toBe('/build-my-plan');
    expect(navPathname('/dreams/4')).toBe('/vision-map');
    expect(groupIdFor('/settings/appearance', groups)).toBeNull();
  });
});

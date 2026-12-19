import { describe, expect, it } from 'vitest';
import { accountMenuItems, activeNavTo, coachItem, groupIdFor, navGroupsFor, navItems, visionMapTabs } from './nav-items';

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
    expect(navGroupsFor(user('USER')).map((group) => group.id)).toEqual(['home', 'wisdom', 'achiever', 'conversion', 'more']);
    const usersOnly = navGroupsFor(user('COACH', ['USE_OWN_PLAN', 'VIEW_USERS']));
    expect(usersOnly.find((group) => group.id === 'admin')?.items.map((item) => item.to)).toEqual(['/settings/users']);
  });
});

describe('every destination (V37 D-37-6, BR-37-1)', () => {
  it('has the method groups of BRD 66 section 7.3, with one Helpers link in More tools (V66 D-66-9, V38.1 D-38.1-1)', () => {
    const groups = navGroupsFor(user('USER'));
    const labels = (id: string) => groups.find((group) => group.id === id)?.items.map((item) => item.label);
    // Today is the first link of Home (D-71-4, restored).
    expect(labels('home')).toEqual(['Today', 'Dashboard', 'Weekly Review', 'Monthly Review']);
    expect(labels('wisdom')).toEqual(['Daily Log', 'Tasks (diligence)', 'Verse Library', 'Character Log', 'Relationship Log']);
    expect(labels('achiever')).toEqual(['Profile Assessment', 'Session Path', 'Gaps & Partners', 'Requests', 'Setbacks & Attempts']);
    expect(labels('conversion')).toEqual(['Dream & Goals', 'Steps', 'Chain Assessment', 'Chain Plans', 'Criticism Log', 'Passion Check']);
    expect(labels('more')).toEqual(['Vision Areas', 'Vision Map', 'Plan checklist', 'Build my plan', 'Goals', 'Obstacles',
      'Helpers', 'Partners', 'Streamline', 'Insights', 'Work Style', 'Journal']);
    expect(groups.flatMap((group) => group.items)).toHaveLength(32);
    expect(groupIdFor('/helpers', groups)).toBe('more');
  });

  it('tells the weekly review from the monthly one by the address (V66 D-66-9)', () => {
    const groups = navGroupsFor(user('USER'));
    const items = groups.flatMap((group) => group.items);
    expect(activeNavTo('/reviews', items, '?type=MONTHLY')).toBe('/reviews?type=MONTHLY');
    expect(activeNavTo('/reviews', items, '?type=WEEKLY&week=2026-12-14')).toBe('/reviews?type=WEEKLY');
    expect(activeNavTo('/reviews', items, '')).toBe('/reviews?type=WEEKLY');
    expect(groupIdFor('/reviews', groups, '?type=MONTHLY')).toBe('home');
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
    expect(groupIdFor('/tasks', groups)).toBe('wisdom');
    expect(groupIdFor('/vision-map/report', groups)).toBe('more');
    expect(groupIdFor('/dreams/4', groups)).toBe('more');
    expect(groupIdFor('/settings/appearance', groups)).toBeNull();
  });
});

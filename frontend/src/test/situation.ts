import type { CoachSituation } from '../types/situation';

/** V134 (FR-134-34): what a coach reads, for tests. */
export function aCoachSituation(overrides: Partial<CoachSituation> = {}): CoachSituation {
  return {
    roleTitle: 'Clerk', organisation: 'Market', roleSince: '2024-02-01', duties: 'Stock reports', background: null, tools: 'Laptop', limits: null, hoursPerWeek: 5,
    entries: [{ id: 1, kind: 'EDUCATION', title: 'Bachelor', details: 'City university', startDate: '2018-10-01', endDate: '2022-07-01' }],
    fields: [{ id: 1, name: 'Licence', type: 'YES_NO', value: 'YES' }, { id: 2, name: 'Free from', type: 'DATE', value: '2024-05-01' }, { id: 3, name: 'Children', type: 'NUMBER', value: '2' }],
    dreams: [{
      dreamId: 2, title: 'Data analyst', items: [
        { id: 4, kind: 'STRENGTH', description: 'Excel', evidence: 'Monthly tables', relevance: 'HIGH', level: 'HAVE', topGap: false, covered: false, nextAction: null, nextActionDue: null },
        { id: 5, kind: 'WEAKNESS', description: 'SQL', evidence: null, relevance: 'HIGH', level: null, topGap: true, covered: true, nextAction: 'Take a course', nextActionDue: '2024-06-01' },
        { id: 6, kind: 'WEAKNESS', description: 'English', evidence: null, relevance: 'LOW', level: null, topGap: false, covered: false, nextAction: 'Join a club', nextActionDue: null },
      ],
    }],
    checkedAt: '2024-07-01T09:00:00Z',
    ...overrides,
  };
}

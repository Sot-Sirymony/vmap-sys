import { describe, expect, it } from 'vitest';
import type { CurrentSituation, SituationFact } from '../../types/situation';
import { keepTyped, partOf, presentValue, valuesOf, withFact } from './partValues';
import { blankEntry } from './situationParts';

const situation: CurrentSituation = {
  started: true, roleTitle: 'Clerk', organisation: 'Market', roleSince: '2020-01-01', duties: null, background: 'From Battambang', tools: null,
  limits: null, hoursPerWeek: 5, entries: [{ ...blankEntry('SKILL'), id: 1, title: 'Excel' }], fields: [], noAiParts: ['WORK'], privateParts: [],
  checkedAt: null, checkDue: false,
};
const fact = (change: Partial<SituationFact>): SituationFact =>
  ({ kind: 'SKILL', title: 'Writing', organisation: null, details: null, startDate: null, endDate: null, evidence: 'wrote', ...change });

describe('V134: facts and typed text on My situation (FR-134-14)', () => {
  it('puts a role in the fields of Work and keeps what the text did not say', () => {
    const role = fact({ kind: 'CURRENT_ROLE', title: 'Data officer', details: 'Reports' });
    expect(partOf(role)).toBe('WORK');
    expect(presentValue(role, situation)).toBe('Clerk, Market');
    expect(withFact(role, 'RESUME', situation)).toMatchObject({ roleTitle: 'Data officer', organisation: 'Market', roleSince: '2020-01-01', duties: 'Reports', noAi: true });
  });

  it('adds a background below the present one', () => {
    const profile = fact({ kind: 'BACKGROUND', title: 'Wants to help hospitals' });
    expect(presentValue(profile, situation)).toBe('From Battambang');
    expect(withFact(profile, 'COVER_LETTER', situation).background).toBe('From Battambang\nWants to help hospitals');
  });

  it('adds a row with its words and where it came from', () => {
    const study = fact({ kind: 'EDUCATION', title: 'BSc', organisation: 'RUPP', details: 'Good' });
    expect(partOf(study)).toBe('BACKGROUND');
    expect(presentValue(study, situation)).toBe('');
    expect(withFact(study, 'RESUME', situation).entries).toEqual([expect.objectContaining({ title: 'BSc', details: 'RUPP. Good', evidence: 'wrote', source: 'RESUME' })]);
  });

  it('keeps typed text and typed rows when a fact is saved beside them', () => {
    const start = valuesOf('SKILLS', situation);
    const typed = { ...start, entries: [{ ...start.entries[0], title: 'Excel, advanced' }] };
    const now = { ...start, entries: [...start.entries, { ...blankEntry('SKILL'), id: 2, title: 'Writing' }] };
    expect(keepTyped(start, typed, now).entries.map((entry) => entry.title)).toEqual(['Excel, advanced', 'Writing']);
    expect(keepTyped(start, start, now)).toEqual(now);
    const work = valuesOf('WORK', situation);
    expect(keepTyped(work, { ...work, duties: 'Typed' }, { ...work, roleTitle: 'Data officer' })).toMatchObject({ duties: 'Typed', roleTitle: 'Data officer' });
  });
});

import { describe, expect, it } from 'vitest';
import { firstMissing, formPath, guidePath, pathToMissing, thenFrom } from './planChain';

describe('the way to what is missing, and back (V99 FR-99-20 to FR-99-22)', () => {
  it('leads to the first missing thing and lists the forms that follow', () => {
    expect(pathToMissing('step', 'task')).toBe('/steps?create=step&then=task');
    expect(pathToMissing('goal', 'task')).toBe('/goals?create=goal&then=step,task');
    expect(pathToMissing('goal', 'step', ['task'])).toBe('/goals?create=goal&then=step,task');
    expect(pathToMissing('dream', 'task')).toBe('/plan/new?then=task');
    expect(pathToMissing('area', 'dream')).toBe('/vision-areas?create=area&then=dream');
    expect(guidePath([], '3')).toBe('/plan/new?areaId=3');
    expect(guidePath(['goal'], '3')).toBe('/plan/new?areaId=3&then=goal');
    expect(formPath('dream', ['task'])).toBe('/dreams?create=dream&form=1&then=task');
  });

  it('names the highest missing thing; nothing when all is there or not known', () => {
    expect(firstMissing({ dream: 0, goal: 0, step: 0 })).toBe('dream');
    expect(firstMissing({ dream: 2, goal: 0, step: 0 })).toBe('goal');
    expect(firstMissing({ dream: 2, goal: 1, step: 3 })).toBeNull();
    expect(firstMissing({})).toBeNull();
  });

  it('reads only forms it knows from the address', () => {
    expect(thenFrom(new URLSearchParams('then=step,evil,task'))).toEqual(['step', 'task']);
    expect(thenFrom(new URLSearchParams('then=https://bad.example'))).toEqual([]);
    expect(thenFrom(new URLSearchParams(''))).toEqual([]);
  });
});

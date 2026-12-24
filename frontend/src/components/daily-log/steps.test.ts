import { describe, expect, it } from 'vitest';
import type { DailyLog, TopItem, TopThree } from '../../types/growth';
import { hourIn, itemScored, stepDone, stepToOpen, stepWithBlueButton, type DailyStepId } from './steps';

const MORNING = new Date('2026-12-24T01:00:00Z'); // 08:00 in Phnom Penh
const EVENING = new Date('2026-12-24T10:00:00Z'); // 17:00 in Phnom Penh

function aLog(overrides: Partial<DailyLog> = {}): DailyLog {
  return {
    date: '2026-12-24', today: '2026-12-24', timeZone: 'Asia/Phnom_Penh', timeZoneSaved: true, chapter: 24, chapterText: [],
    read: false, captured: false, planned: false, reflected: false, complete: false, streak: 0, ...overrides,
  };
}

const task = (scored: boolean): TopItem => ({
  kind: 'TASK', id: 4, code: 'T-004', title: 'Call the bank', status: 'IN_PROGRESS', position: 1,
  rightThing: scored ? false : null, quality: scored ? 3 : null, finished: scored ? false : null,
});
const top = (...items: TopItem[]): TopThree => ({
  date: '2026-12-24', weekStart: '2026-12-21', items, taskDiligencePercent: null, rightThingCount: 0, rightThingFinished: 0,
});
const morningDone = { read: true, captured: true, planned: true };

describe('the step that opens by itself (V101 D-101-3, D-101-4, FR-101-12)', () => {
  it.each([
    ['nothing done', {}, top(), MORNING, 'read'],
    ['read', { read: true }, top(), MORNING, 'capture'],
    ['read and captured', { read: true, captured: true }, top(), MORNING, 'plan'],
    ['only planned', { planned: true }, top(), EVENING, 'read'],
    ['planned, with a top 3', morningDone, top(task(false)), MORNING, 'execute'],
    ['planned, without a top 3, in the morning', morningDone, top(), MORNING, null],
    ['planned, without a top 3, at 5 p.m.', morningDone, top(), EVENING, 'reflect'],
    ['all four other steps done, in the morning', morningDone, top(task(true)), MORNING, 'reflect'],
    ['a top 3 that could not be loaded, in the morning', morningDone, null, MORNING, null],
    ['everything', { ...morningDone, reflected: true }, top(), EVENING, null],
  ] as const)('%s', (_, done, three, now, step) => {
    expect(stepToOpen(aLog(done), three, now)).toBe(step);
  });

  it('is Reflect for a day in the past, at any hour', () => {
    expect(stepToOpen(aLog({ ...morningDone, date: '2026-12-20' }), top(), MORNING)).toBe('reflect');
  });

  it('passes Execute over once the person went on', () => {
    expect(stepToOpen(aLog(morningDone), top(task(false)), EVENING, true)).toBe('reflect');
    expect(stepToOpen(aLog(morningDone), top(task(false)), MORNING, true)).toBeNull();
  });

  it('uses the time zone of the person, and the browser when the zone is unknown', () => {
    expect(hourIn('Asia/Phnom_Penh', EVENING)).toBe(17);
    expect(hourIn('UTC', EVENING)).toBe(10);
    expect(hourIn('No/Such', EVENING)).toBe(EVENING.getHours());
  });
});

describe('done and the blue button (V101 FR-101-10, FR-101-11)', () => {
  it('knows when an item of the top 3 is scored', () => {
    expect(itemScored(task(true))).toBe(true);
    expect(itemScored({ ...task(true), quality: null })).toBe(false);
    expect(itemScored({ ...task(false), kind: 'STEP', status: 'COMPLETED' })).toBe(true);
    expect(stepDone('execute', aLog(), top())).toBe(false);
    expect(stepDone('execute', aLog(), top(task(true), task(false)))).toBe(false);
  });

  it('gives one blue button: to the first open step that is not done', () => {
    const open = (...steps: DailyStepId[]) => new Set(steps);
    expect(stepWithBlueButton(open('capture', 'read'), aLog(), top())).toBe('read');
    expect(stepWithBlueButton(open('capture', 'read'), aLog({ read: true }), top())).toBe('capture');
    expect(stepWithBlueButton(open('read'), aLog({ read: true }), top())).toBeUndefined();
    expect(stepWithBlueButton(open('execute', 'reflect'), aLog(), top())).toBe('reflect');
    expect(stepWithBlueButton(open('execute', 'reflect'), aLog(), top(task(true)))).toBe('execute');
    expect(stepWithBlueButton(open('execute', 'reflect'), aLog(), top(task(true)), true)).toBe('reflect');
    expect(stepWithBlueButton(open(), aLog(), top())).toBeUndefined();
  });
});

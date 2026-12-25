import type { DailyLog, TopItem, TopThree } from '../../types/growth';

/** V101 (FR-101-08): the five steps of the Daily Log, in order. */
export const DAILY_STEPS = ['read', 'capture', 'plan', 'execute', 'reflect'] as const;
export type DailyStepId = (typeof DAILY_STEPS)[number];

/** D-101-4: Reflect opens by itself from 5 p.m. */
const EVENING_HOUR = 17;

/** The hour of the day where the person is; the browser's hour when the saved time zone is not known here. */
export function hourIn(timeZone: string, now: Date): number {
  try {
    return Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone }).format(now));
  } catch {
    return now.getHours();
  }
}

export function itemScored(item: TopItem): boolean {
  if (item.kind === 'STEP') return item.status === 'COMPLETED';
  return typeof item.rightThing === 'boolean' && typeof item.quality === 'number' && typeof item.finished === 'boolean';
}

/** The top 3 as the page knows it: undefined while it loads, null when it could not be loaded. */
export type TopState = TopThree | null | undefined;

export function stepDone(step: DailyStepId, log: DailyLog, top: TopState): boolean {
  switch (step) {
    case 'read': return log.read;
    case 'capture': return log.captured;
    case 'plan': return log.planned;
    case 'execute': return Boolean(top?.items.length) && top!.items.every(itemScored);
    default: return log.reflected;
  }
}

/**
 * D-101-3, D-101-4: the step that opens by itself: the first one that is not
 * done. Execute is passed over without a top 3 (FR-101-12) or once the person
 * has gone on. Reflect waits for the evening, unless all four other steps are
 * done; a day in the past has had its evening.
 */
export function stepToOpen(log: DailyLog, top: TopState, now: Date, executePassed = false): DailyStepId | null {
  const next = DAILY_STEPS.find((step) => {
    if (step === 'execute' && (executePassed || !top?.items.length)) return false;
    return !stepDone(step, log, top);
  });
  if (next !== 'reflect') return next ?? null;
  const evening = log.date !== log.today || hourIn(log.timeZone, now) >= EVENING_HOUR;
  return evening || stepDone('execute', log, top) ? 'reflect' : null;
}

/**
 * FR-101-10, FR-101-11: of the open steps, the first that is not done has the
 * blue button. Execute keeps it until the person goes on, so the last score
 * does not take the way to the next step away.
 */
export function stepWithBlueButton(open: ReadonlySet<DailyStepId>, log: DailyLog, top: TopState, executePassed = false): DailyStepId | undefined {
  return DAILY_STEPS.find((step) => open.has(step)
    && (step === 'execute' ? Boolean(top?.items.length) && !executePassed : !stepDone(step, log, top)));
}

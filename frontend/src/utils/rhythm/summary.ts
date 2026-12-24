/**
 * V92 (FR-92-20 to FR-92-22): turns the single timings a page holds in memory
 * into about 20 summary numbers. Timings only: there is no place for a letter,
 * a key name, the order of keys or a position.
 */

/** FR-92-20: milliseconds, or shares of the key presses for the two rates. */
export type TypingSummary = {
  keys: number;
  holdMean: number;
  holdSd: number;
  holdMedian: number;
  flightMean: number;
  flightSd: number;
  flightP10: number;
  flightMedian: number;
  flightP90: number;
  pauseRate: number;
  backspaceRate: number;
};

/** FR-92-21: speed in pixels per millisecond, straightness 0 to 1, times in milliseconds. */
export type MouseSummary = {
  moves: number;
  speedMean: number;
  speedSd: number;
  straightness: number;
  clicks: number;
  clickHoldMean: number;
  prePauseMean: number;
};

export type BehaviourScriptName = 'KHMER' | 'OTHER';

/** What the page sends for one block (FR-92-22). */
export type BehaviourBlock = { script: BehaviourScriptName; typing: TypingSummary; mouse: MouseSummary | null };

/** The single timings of one block of typing; never which key. */
export type TypingTimings = { holds: number[]; flights: number[]; keys: number; pauses: number; backspaces: number };

/** The single measures of mouse movement; never a position. */
export type MouseTimings = { speeds: number[]; straightness: number[]; clickHolds: number[]; prePauses: number[]; moves: number };

/** Fewer mouse moves than this say too little, so no mouse numbers are sent. */
export const FEWEST_MOUSE_MOVES = 20;

export function mean(values: number[]): number {
  return values.length === 0 ? 0 : values.reduce((total, value) => total + value, 0) / values.length;
}

/** The sample standard deviation; 0 below two values. */
export function spread(values: number[]): number {
  if (values.length < 2) return 0;
  const average = mean(values);
  return Math.sqrt(values.reduce((total, value) => total + (value - average) ** 2, 0) / (values.length - 1));
}

/** The p-th percentile (0 to 1), with straight-line steps between values. */
export function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const position = (sorted.length - 1) * p;
  const below = Math.floor(position);
  const above = Math.ceil(position);
  return sorted[below] + (sorted[above] - sorted[below]) * (position - below);
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, Number.isFinite(value) ? value : 0));
const ms = (value: number) => Math.round(clamp(value, 0, 5000) * 10) / 10;
const share = (value: number) => Math.round(clamp(value, 0, 1) * 1000) / 1000;

export function summariseTyping(timings: TypingTimings): TypingSummary {
  const keys = Math.max(1, timings.keys);
  return {
    keys: timings.keys,
    holdMean: ms(mean(timings.holds)),
    holdSd: ms(spread(timings.holds)),
    holdMedian: ms(percentile(timings.holds, 0.5)),
    flightMean: ms(mean(timings.flights)),
    flightSd: ms(spread(timings.flights)),
    flightP10: ms(percentile(timings.flights, 0.1)),
    flightMedian: ms(percentile(timings.flights, 0.5)),
    flightP90: ms(percentile(timings.flights, 0.9)),
    pauseRate: share(timings.pauses / keys),
    backspaceRate: share(timings.backspaces / keys),
  };
}

/** Null when the mouse moved too little to say anything. */
export function summariseMouse(timings: MouseTimings): MouseSummary | null {
  if (timings.moves < FEWEST_MOUSE_MOVES) return null;
  const speed = (value: number) => Math.round(clamp(value, 0, 100) * 1000) / 1000;
  return {
    moves: Math.min(timings.moves, 100_000),
    speedMean: speed(mean(timings.speeds)),
    speedSd: speed(spread(timings.speeds)),
    straightness: share(timings.straightness.length === 0 ? 1 : mean(timings.straightness)),
    clicks: Math.min(timings.clickHolds.length, 10_000),
    clickHoldMean: ms(mean(timings.clickHolds)),
    prePauseMean: Math.round(clamp(mean(timings.prePauses), 0, 60_000) * 10) / 10,
  };
}

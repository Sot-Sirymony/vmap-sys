import { describe, expect, it, vi } from 'vitest';
import { MouseCollector } from './mouseRhythm';
import { mean, percentile, spread, summariseMouse, summariseTyping } from './summary';
import { isMeasurable, isSecretField, TypingCollector, type KeyEventLike } from './typingRhythm';
import { hasKeyboardAndMouse } from './device';

const NUMBER_NAMES = ['keys', 'holdMean', 'holdSd', 'holdMedian', 'flightMean', 'flightSd', 'flightP10', 'flightMedian',
  'flightP90', 'pauseRate', 'backspaceRate'];

/** Types the given characters, one key at a time, with a steady rhythm. */
function type(collector: TypingCollector, keys: string[], start = 0, gap = 150, hold = 90, target?: EventTarget) {
  let at = start;
  for (const key of keys) {
    collector.keyDown({ key, timeStamp: at, target });
    collector.keyUp({ key, timeStamp: at + hold, target });
    at += gap;
  }
  return at;
}

describe('summary numbers (FR-92-20)', () => {
  it('works out the mean, spread and percentiles', () => {
    expect(mean([])).toBe(0);
    expect(mean([2, 4])).toBe(3);
    expect(spread([5])).toBe(0);
    expect(spread([2, 4])).toBeCloseTo(Math.SQRT2);
    expect(percentile([], 0.5)).toBe(0);
    expect(percentile([1, 2, 3, 4], 0.5)).toBe(2.5);
    expect(percentile([10, 1, 5], 0.9)).toBeCloseTo(9);
  });

  it('keeps every number in its range', () => {
    const summary = summariseTyping({ holds: [9000, Number.NaN], flights: [], keys: 0, pauses: 5, backspaces: 9 });
    expect(summary.holdMean).toBeLessThanOrEqual(5000);
    expect(summary.pauseRate).toBe(1);
    expect(summary.flightMean).toBe(0);
  });

  it('sends no mouse numbers when the mouse hardly moved', () => {
    expect(summariseMouse({ speeds: [1], straightness: [], clickHolds: [], prePauses: [], moves: 3 })).toBeNull();
    const mouse = summariseMouse({ speeds: Array(30).fill(0.5), straightness: [], clickHolds: [100], prePauses: [400], moves: 30 });
    expect(mouse).toMatchObject({ moves: 30, speedMean: 0.5, straightness: 1, clicks: 1, clickHoldMean: 100, prePauseMean: 400 });
  });
});

describe('typing rhythm (FR-92-20, FR-92-22 to FR-92-24)', () => {
  it('hands over one block of summary numbers every 100 key presses, with no letters or keys in it', () => {
    const onBlock = vi.fn();
    const collector = new TypingCollector(onBlock);
    const keys = Array.from({ length: 99 }, (_, index) => 'secret words'[index % 12]);
    type(collector, keys);
    expect(onBlock).not.toHaveBeenCalled();
    expect(collector.pending).toBe(99);
    type(collector, ['Backspace'], 99 * 150);

    expect(onBlock).toHaveBeenCalledTimes(1);
    const [summary, script] = onBlock.mock.calls[0];
    expect(script).toBe('OTHER');
    expect(Object.keys(summary).sort()).toEqual([...NUMBER_NAMES].sort());
    expect(Object.values(summary).every((value) => typeof value === 'number')).toBe(true);
    expect(JSON.stringify(summary)).not.toMatch(/secret|words|Backspace/);
    expect(summary.holdMean).toBe(90);
    expect(summary.flightMedian).toBe(150);
    expect(summary.backspaceRate).toBe(0.01);
    expect(collector.pending).toBe(0);
  });

  it('marks a block in Khmer when most keys are Khmer letters (FR-92-24)', () => {
    const onBlock = vi.fn();
    const collector = new TypingCollector(onBlock, 10);
    type(collector, Array(10).fill('ក'));
    expect(onBlock.mock.calls[0][1]).toBe('KHMER');
  });

  it('counts a long gap as a pause rather than a time between keys', () => {
    const onBlock = vi.fn();
    const collector = new TypingCollector(onBlock, 4);
    type(collector, ['a', 'b'], 0);
    type(collector, ['c', 'd'], 10_000);
    expect(onBlock.mock.calls[0][0].pauseRate).toBe(0.25);
    expect(onBlock.mock.calls[0][0].flightMean).toBe(150);
  });

  it('only times a hold while one key is down, so overlapping keys are not paired', () => {
    const onBlock = vi.fn();
    const collector = new TypingCollector(onBlock, 2);
    collector.keyDown({ key: 'a', timeStamp: 0 });
    collector.keyDown({ key: 'b', timeStamp: 50 });
    collector.keyUp({ key: 'a', timeStamp: 80 });
    collector.keyUp({ key: 'b', timeStamp: 120 });
    expect(onBlock.mock.calls[0][0].holdMean).toBe(0);
    collector.keyUp({ key: 'x', timeStamp: 200 });
  });

  it('never measures repeats, input methods, shortcuts, modifier keys or unknown keys (FR-92-23)', () => {
    const base: KeyEventLike = { key: 'a', timeStamp: 0 };
    expect(isMeasurable(base)).toBe(true);
    expect(isMeasurable({ ...base, repeat: true })).toBe(false);
    expect(isMeasurable({ ...base, isComposing: true })).toBe(false);
    expect(isMeasurable({ ...base, keyCode: 229 })).toBe(false);
    expect(isMeasurable({ ...base, key: 'Unidentified' })).toBe(false);
    expect(isMeasurable({ ...base, key: '' })).toBe(false);
    expect(isMeasurable({ ...base, ctrlKey: true })).toBe(false);
    expect(isMeasurable({ ...base, metaKey: true })).toBe(false);
    expect(isMeasurable({ ...base, key: 'Shift' })).toBe(false);
  });

  it('never measures passwords, codes, email or anything marked off (FR-92-23)', () => {
    const input = (attributes: Record<string, string>) => {
      const element = document.createElement('input');
      Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, value));
      return element;
    };
    expect(isSecretField(input({ type: 'password' }))).toBe(true);
    expect(isSecretField(input({ type: 'email' }))).toBe(true);
    expect(isSecretField(input({ autocomplete: 'one-time-code' }))).toBe(true);
    expect(isSecretField(input({ inputmode: 'numeric' }))).toBe(true);
    const wrapper = document.createElement('div');
    wrapper.setAttribute('data-rhythm-off', '');
    const inside = document.createElement('textarea');
    wrapper.appendChild(inside);
    expect(isSecretField(inside)).toBe(true);
    expect(isSecretField(input({ type: 'text' }))).toBe(false);
    expect(isSecretField(document.createElement('textarea'))).toBe(false);
    expect(isSecretField(null)).toBe(false);

    const onBlock = vi.fn();
    const collector = new TypingCollector(onBlock, 2);
    type(collector, ['1', '2', '3'], 0, 150, 90, input({ type: 'password' }));
    expect(collector.pending).toBe(0);
  });

  it('forgets everything on reset', () => {
    const onBlock = vi.fn();
    const collector = new TypingCollector(onBlock);
    type(collector, ['a', 'b', 'c']);
    collector.reset();
    expect(collector.pending).toBe(0);
  });
});

describe('mouse rhythm (FR-92-21)', () => {
  it('measures speed, straightness, the pause before a click and the click, never a position', () => {
    const mouse = new MouseCollector();
    for (let index = 0; index <= 30; index += 1) mouse.move({ pointerType: 'mouse', clientX: index * 10, clientY: 100, timeStamp: index * 10 });
    mouse.down({ pointerType: 'mouse', clientX: 300, clientY: 100, timeStamp: 700 });
    mouse.up({ pointerType: 'mouse', clientX: 300, clientY: 100, timeStamp: 800 });
    mouse.up({ pointerType: 'mouse', clientX: 300, clientY: 100, timeStamp: 900 });

    const summary = mouse.take();
    expect(summary).toMatchObject({ moves: 30, speedMean: 1, straightness: 1, clicks: 1, clickHoldMean: 100, prePauseMean: 400 });
    expect(JSON.stringify(summary)).not.toMatch(/clientX|clientY|300/);
    expect(mouse.take()).toBeNull();
  });

  it('ignores touch and pen, and splits strokes at a rest', () => {
    const mouse = new MouseCollector();
    mouse.move({ pointerType: 'touch', clientX: 0, clientY: 0, timeStamp: 0 });
    mouse.down({ pointerType: 'pen', clientX: 0, clientY: 0, timeStamp: 0 });
    for (let index = 0; index < 15; index += 1) mouse.move({ clientX: index * 10, clientY: (index % 2) * 10, timeStamp: index * 10 });
    for (let index = 0; index < 15; index += 1) mouse.move({ clientX: index * 10, clientY: 0, timeStamp: 1000 + index * 10 });
    const summary = mouse.take();
    expect(summary?.moves).toBe(28);
    expect(summary?.straightness).toBeLessThan(1);
    expect(summary?.clicks).toBe(0);
  });
});

describe('device (AC-92-16)', () => {
  it('needs a fine pointer, and assumes a computer when it cannot tell', () => {
    const original = window.matchMedia;
    Object.defineProperty(window, 'matchMedia', { configurable: true, value: () => ({ matches: false }) });
    expect(hasKeyboardAndMouse()).toBe(false);
    Object.defineProperty(window, 'matchMedia', { configurable: true, value: undefined });
    expect(hasKeyboardAndMouse()).toBe(true);
    Object.defineProperty(window, 'matchMedia', { configurable: true, value: original });
  });
});

import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DURATIONS, movingIn } from '../../design/serenity/motion';
import { SERENITY_SCENES } from '../../types/serenity';
import { SceneMotion } from './SceneMotion';

const LIGHTS = ['SUNRISE', 'MORNING', 'AFTERNOON', 'SUNSET', 'NIGHT'] as const;

describe('movement in the scenes (BRD V146, FR-146-32)', () => {
  afterEach(() => { vi.restoreAllMocks(); });

  it('always takes the time the specification gives, also when there is more of it', () => {
    for (const scene of SERENITY_SCENES) for (const light of LIGHTS) for (const intensity of ['LOW', 'MEDIUM', 'HIGH'] as const) {
      for (const { kind, seconds, start } of movingIn(scene, light, intensity)) {
        expect(seconds).toBeGreaterThanOrEqual(DURATIONS[kind][0]);
        expect(seconds).toBeLessThanOrEqual(DURATIONS[kind][1]);
        expect(start).toBeLessThanOrEqual(seconds);
      }
    }
  });

  it('has more things that go further with a higher intensity', () => {
    for (const scene of SERENITY_SCENES) {
      const [low, high] = (['LOW', 'HIGH'] as const).map((intensity) => movingIn(scene, 'AFTERNOON', intensity));
      expect(high.length).toBeGreaterThan(low.length);
      expect(Math.max(...high.map(({ far }) => far))).toBeGreaterThan(Math.max(...low.map(({ far }) => far)));
    }
  });

  it('moves what belongs to the scene and the hour', () => {
    const kinds = (...of: Parameters<typeof movingIn>) => new Set(movingIn(...of).map(({ kind }) => kind));
    expect(kinds('CHERRY_BLOSSOM', 'MORNING', 'LOW')).toContain('petal');
    expect(kinds('MISTY_FOREST', 'MORNING', 'LOW')).toContain('mist');
    expect(kinds('OCEAN_BREEZE', 'MORNING', 'LOW')).toContain('water');
    expect(kinds('ALPINE_MEADOW', 'NIGHT', 'LOW')).toContain('star');
    expect(kinds('ALPINE_MEADOW', 'NIGHT', 'LOW')).not.toContain('sunlight');
    expect(kinds('ALPINE_MEADOW', 'AFTERNOON', 'LOW')).not.toContain('star');
  });

  it('stands still in a hidden tab', () => {
    const { container } = render(<SceneMotion scene="CHERRY_BLOSSOM" light="NIGHT" intensity="LOW" />);
    expect(container.firstElementChild).not.toHaveAttribute('data-paused');
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    expect(container.firstElementChild).toHaveAttribute('data-paused');
  });

  describe('how often it is drawn (NFR-146-06)', () => {
    let drawings = 0;
    const pause = vi.fn();
    beforeEach(() => {
      vi.useFakeTimers();
      drawings = 0;
      const animation = { pause, get currentTime() { return 0; }, set currentTime(_: number) { drawings += 1; } };
      Object.defineProperty(Element.prototype, 'getAnimations', { configurable: true, value: () => [animation] });
    });
    afterEach(() => {
      Reflect.deleteProperty(Element.prototype, 'getAnimations');
      vi.useRealTimers();
    });
    const show = (scene: 'ALPINE_MEADOW' | 'CHERRY_BLOSSOM' = 'ALPINE_MEADOW') => {
      const { container, unmount } = render(<SceneMotion scene={scene} light="AFTERNOON" intensity="LOW" />);
      const things = container.firstElementChild!.children.length;
      const drawnIn = (ms: number) => {
        drawings = 0;
        vi.advanceTimersByTime(ms);
        return drawings / things;
      };
      return { drawnIn, unmount };
    };

    it('is a few times a second, petals more often, and never after it has gone', () => {
      const meadow = show();
      expect(pause).toHaveBeenCalled();
      expect(meadow.drawnIn(2000)).toBe(8);
      meadow.unmount();
      expect(meadow.drawnIn(1000)).toBe(0);
      expect(show('CHERRY_BLOSSOM').drawnIn(2000)).toBeGreaterThanOrEqual(22);
    });

    it.each(['scroll', 'wheel', 'pointerdown', 'keydown'])('waits while the page is in use: %s', (name) => {
      const { drawnIn } = show();
      expect(drawnIn(1000)).toBeGreaterThan(0);
      document.body.dispatchEvent(new Event(name));
      expect(drawnIn(900)).toBe(0);
      expect(drawnIn(2000)).toBeGreaterThan(0);
    });

    it('stops on a computer that is too slow for it', () => {
      vi.stubGlobal('requestAnimationFrame', (draw: FrameRequestCallback) => setTimeout(() => draw(0), 100));
      const { drawnIn } = show();
      expect(drawnIn(1000)).toBeGreaterThan(0);
      vi.advanceTimersByTime(4000);
      expect(drawnIn(3000)).toBe(0);
      vi.unstubAllGlobals();
    });
  });
});

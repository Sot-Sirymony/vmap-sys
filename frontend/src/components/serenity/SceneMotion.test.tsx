import { act, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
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

  it('is drawn a few times a second, petals more often, and stops with the tab (NFR-146-06)', () => {
    vi.useFakeTimers();
    const animation = { currentTime: 0, pause: vi.fn() };
    Object.defineProperty(Element.prototype, 'getAnimations', { configurable: true, value: () => [animation] });
    let drawings = 0;
    Object.defineProperty(animation, 'currentTime', { get: () => 0, set: () => { drawings += 1; } });
    const drawnIn = (scene: 'ALPINE_MEADOW' | 'CHERRY_BLOSSOM') => {
      const { container, unmount } = render(<SceneMotion scene={scene} light="AFTERNOON" intensity="LOW" />);
      const things = container.firstElementChild!.children.length;
      drawings = 0;
      vi.advanceTimersByTime(1000);
      const perThing = drawings / things;
      unmount();
      drawings = 0;
      vi.advanceTimersByTime(1000);
      expect(drawings).toBe(0);
      return perThing;
    };
    try {
      expect(drawnIn('ALPINE_MEADOW')).toBe(8);
      expect(animation.pause).toHaveBeenCalled();
      expect(drawnIn('CHERRY_BLOSSOM')).toBeGreaterThanOrEqual(24);
    } finally {
      Reflect.deleteProperty(Element.prototype, 'getAnimations');
      vi.useRealTimers();
    }
  });
});

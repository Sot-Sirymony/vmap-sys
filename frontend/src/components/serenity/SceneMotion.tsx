import './SceneMotion.css';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { Daylight } from '../../design/serenity/light';
import { movingIn } from '../../design/serenity/motion';
import { FOCUS } from '../../design/serenity/scenes';
import type { SerenityIntensity, SerenityScene } from '../../types/serenity';
import { svgUrl } from './svgUrl';

/**
 * Drawings a second. Each one makes the browser put the whole window together
 * again. Most things go two or three pixels in a second, so more would look the
 * same; petals fall faster.
 */
const DRAWINGS = 4;
const DRAWINGS_WITH_PETALS = 12;
/** While somebody scrolls, clicks or types the scene waits, so the page has the computer to itself; and this long after. */
const QUIET_MS = 1000;
const IN_USE = ['scroll', 'wheel', 'pointerdown', 'keydown'] as const;
/** So many drawings after each other that each kept the page waiting this long: the computer is too slow for a moving scene. */
const SLOW_MS = 120;
const SLOW_DRAWINGS = 6;

/** Whether the tab is in front; nothing moves in one that is not. */
function useTabShown(): boolean {
  const [shown, setShown] = useState(() => document.visibilityState !== 'hidden');
  useEffect(() => {
    const look = () => setShown(document.visibilityState !== 'hidden');
    document.addEventListener('visibilitychange', look);
    return () => document.removeEventListener('visibilitychange', look);
  }, []);
  return shown;
}

/** BRD V146 (FR-146-32): clouds, petals, mist, stars, water and sunlight, over the still picture. */
export function SceneMotion({ scene, light, intensity }: Readonly<{ scene: SerenityScene; light: Daylight; intensity: SerenityIntensity }>) {
  const shown = useTabShown();
  const things = useMemo(() => movingIn(scene, light, intensity), [scene, light, intensity]);
  const scenery = useRef<HTMLDivElement>(null);
  // The animations are held and moved on by hand. Left to run, the browser draws the whole window 60 times a second.
  useEffect(() => {
    if (!shown) return undefined;
    const animations = [...scenery.current!.children].flatMap((thing) => thing.getAnimations?.() ?? []);
    if (animations.length === 0) return undefined;
    animations.forEach((animation) => animation.pause());
    const step = 1000 / (things.some(({ kind }) => kind === 'petal') ? DRAWINGS_WITH_PETALS : DRAWINGS);
    let used = -QUIET_MS;
    let slow = 0;
    let waiting = false;
    let frame = 0;
    const use = () => { used = performance.now(); };
    const timer = setInterval(() => {
      const now = performance.now();
      if (waiting || now - used < QUIET_MS) return;
      // One step at a time: after a wait the scene goes on from where it stood.
      for (const animation of animations) animation.currentTime = Number(animation.currentTime ?? 0) + step;
      waiting = true;
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => {
          waiting = false;
          slow = performance.now() - now > SLOW_MS ? slow + 1 : 0;
          if (slow >= SLOW_DRAWINGS) clearInterval(timer);
        });
      });
    }, step);
    IN_USE.forEach((name) => window.addEventListener(name, use, { capture: true, passive: true }));
    return () => {
      clearInterval(timer);
      cancelAnimationFrame(frame);
      IN_USE.forEach((name) => window.removeEventListener(name, use, { capture: true }));
    };
  }, [things, shown]);
  return (
    <div ref={scenery} className="scene-motion" data-paused={shown ? undefined : ''} style={{ '--focus': FOCUS[scene].phone / 100 } as CSSProperties}>
      {things.map((thing, index) => (
        <span key={`${thing.kind}-${index}`} className={`scene-motion__${thing.kind}`} style={{
          left: `${thing.left}%`, top: `${thing.top}%`, width: `${thing.width}%`, height: `${thing.height}%`,
          backgroundImage: thing.drawing ? `url("${svgUrl(thing.drawing)}")` : undefined,
          animationDuration: `${thing.seconds}s`, animationDelay: `-${thing.start}s`,
          '--far': thing.far, '--colour': thing.colour, '--most': thing.opacity,
        } as CSSProperties} />
      ))}
    </div>
  );
}

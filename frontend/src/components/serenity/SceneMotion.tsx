import './SceneMotion.css';
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import type { Daylight } from '../../design/serenity/light';
import { movingIn } from '../../design/serenity/motion';
import { FOCUS } from '../../design/serenity/scenes';
import type { SerenityIntensity, SerenityScene } from '../../types/serenity';
import { svgUrl } from './svgUrl';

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
  return (
    <div className="scene-motion" data-paused={shown ? undefined : ''} style={{ '--focus': FOCUS[scene].phone / 100 } as CSSProperties}>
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

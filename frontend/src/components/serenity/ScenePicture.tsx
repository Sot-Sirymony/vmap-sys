import { useMemo } from 'react';
import { drawScene } from '../../design/serenity/scenes';
import { useDaylight } from '../../hooks/useDaylight';
import type { SerenityLighting, SerenityScene } from '../../types/serenity';
import { svgUrl } from './svgUrl';

/** BRD V146 (FR-146-04): the small picture of a scene in the gallery, in the light that is on. */
export function ScenePicture({ scene, lighting }: Readonly<{ scene: SerenityScene; lighting: SerenityLighting }>) {
  const light = useDaylight(lighting);
  const source = useMemo(() => svgUrl(drawScene(scene, light)), [scene, light]);
  return <img className="serenity-scene__picture" src={source} alt="" />;
}

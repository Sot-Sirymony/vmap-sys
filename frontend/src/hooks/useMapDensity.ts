import { useThemeSettings } from '../context/ThemeModeContext';
import { useStoredState } from './useStoredState';

export type MapDensity = 'standard' | 'compact';

/** V122 (FR-122-09), V124 (FR-124-07): one density for the Map and the Timeline; until it is chosen it follows Appearance. */
export function useMapDensity(): [MapDensity, (density: MapDensity) => void] {
  const { settings } = useThemeSettings();
  const [chosen, setChosen] = useStoredState<MapDensity | ''>('vms-map-density', '');
  return [chosen || (settings.density === 'compact' ? 'compact' : 'standard'), setChosen];
}

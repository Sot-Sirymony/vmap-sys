import { tr } from '../i18n/translate';
import type { SerenityAccent, SerenityIntensity, SerenityLighting, SerenityScene } from '../types/serenity';

/** BRD V146: the words for Serenity's choices, for Appearance and the quick button on Today. */
export const serenitySceneLabels: Record<SerenityScene, string> = {
  ALPINE_MEADOW: tr('Alpine Meadow'),
  MISTY_FOREST: tr('Misty Forest'),
  OCEAN_BREEZE: tr('Ocean Breeze'),
  CHERRY_BLOSSOM: tr('Cherry Blossom'),
  GOLDEN_HORIZON: tr('Golden Horizon'),
  STARRY_NIGHT: tr('Starry Night'),
  CLOUD_VALLEY: tr('Cloud Valley'),
  KHMER_SERENITY: tr('Khmer Serenity'),
};

export const serenityLightingLabels: Record<SerenityLighting, string> = {
  AUTO: tr('Auto'),
  MORNING: tr('Morning'),
  DAY: tr('Day'),
  SUNSET: tr('Sunset'),
  NIGHT: tr('Night'),
};

export const serenityAccentLabels: Record<SerenityAccent, string> = {
  OCEAN_BLUE: tr('Ocean Blue'),
  PINE: tr('Pine'),
  IRIS: tr('Iris'),
};

export const serenityIntensityLabels: Record<SerenityIntensity, string> = {
  LOW: tr('Low'),
  MEDIUM: tr('Medium'),
  HIGH: tr('High'),
};

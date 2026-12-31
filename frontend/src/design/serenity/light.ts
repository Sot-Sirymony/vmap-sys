import type { SerenityScene } from '../../types/serenity';

/** The five lights the pictures are drawn in. `utils/serenityLight.ts` finds the one for the clock. */
export type Daylight = 'SUNRISE' | 'MORNING' | 'AFTERNOON' | 'SUNSET' | 'NIGHT';

export const DAYLIGHTS: readonly Daylight[] = ['SUNRISE', 'MORNING', 'AFTERNOON', 'SUNSET', 'NIGHT'];

type LightRecipe = {
  /** Top, middle and horizon of the sky. */
  sky: [string, string, string];
  sun: string;
  /** How high the sun or moon stands, 0 at the top of the picture. */
  sunY: number;
  /** What the light does to every colour of the land, and how much. */
  tint: string;
  tintAmount: number;
  /** The air between near and far. */
  haze: string;
  cloud: string;
  /** 0 to 1: how many stars show. */
  stars: number;
};

export const LIGHTS: Record<Daylight, LightRecipe> = {
  SUNRISE: { sky: ['#A3BCE6', '#F3CFC6', '#FFE8CE'], sun: '#FFF3D6', sunY: 372, tint: '#FFC9AE', tintAmount: 0.24, haze: '#FBE2D3', cloud: '#FFF1E6', stars: 0 },
  MORNING: { sky: ['#93C3F1', '#C9E2F7', '#F4F7F0'], sun: '#FFF9E2', sunY: 236, tint: '#E6F1FF', tintAmount: 0.14, haze: '#DDEBF6', cloud: '#FFFFFF', stars: 0 },
  AFTERNOON: { sky: ['#69AFEA', '#A9D4F4', '#E4F2FA'], sun: '#FFFCEB', sunY: 150, tint: '#FFFFFF', tintAmount: 0, haze: '#D2E7F4', cloud: '#FFFFFF', stars: 0 },
  SUNSET: { sky: ['#8381BD', '#EFA594', '#FFD6A8'], sun: '#FFEBC4', sunY: 414, tint: '#C9695F', tintAmount: 0.36, haze: '#F6C3A8', cloud: '#FBD0BC', stars: 0 },
  NIGHT: { sky: ['#0F1B3D', '#25376A', '#4C5E96'], sun: '#F6F2DE', sunY: 190, tint: '#15234A', tintAmount: 0.72, haze: '#34487D', cloud: '#5E70A6', stars: 1 },
};

/** The colour each scene is known by, laid over its sky (section 4.1 of the specification). */
export const SKY_TINTS: Partial<Record<SerenityScene, [string, number]>> = {
  MISTY_FOREST: ['#B9D9C8', 0.34],
  OCEAN_BREEZE: ['#8FDDEB', 0.16],
  CHERRY_BLOSSOM: ['#F6CFE4', 0.34],
  STARRY_NIGHT: ['#6F63B0', 0.36],
  KHMER_SERENITY: ['#F8E6B4', 0.3],
};

/** Golden Horizon is golden at every hour, so its sky is its own (blue under orange turns grey). */
const GOLDEN_SKY: Record<Daylight, [string, string, string]> = {
  SUNRISE: ['#B9B4DC', '#FBC9AE', '#FFE6BE'],
  MORNING: ['#A9C4EA', '#FBDDC4', '#FFF0CF'],
  AFTERNOON: ['#8FBBE8', '#F8DDBB', '#FFEBC0'],
  SUNSET: ['#9A6FA8', '#F4936F', '#FFCE86'],
  NIGHT: ['#1B1C44', '#463C6C', '#8A6280'],
};

function channels(hex: string): [number, number, number] {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/** `share` of the second colour in the first. */
export function mix(from: string, to: string, share: number): string {
  const [a, b] = [channels(from), channels(to)];
  return `#${a.map((value, index) => Math.round(value + (b[index] - value) * share).toString(16).padStart(2, '0')).join('')}`;
}

export type Brush = {
  light: Daylight;
  recipe: LightRecipe;
  sky: [string, string, string];
  haze: string;
  /** A colour of the land in this light; `distance` 0 is at the person's feet, 1 on the horizon. */
  land: (colour: string, distance?: number) => string;
};

export function brushFor(scene: SerenityScene, light: Daylight): Brush {
  const recipe = LIGHTS[light];
  const [tint, amount] = SKY_TINTS[scene] ?? ['#ffffff', 0];
  // At night a scene keeps its own cast, but stays dark.
  const cast = light === 'NIGHT' ? amount * 0.35 : amount;
  const sky = (scene === 'GOLDEN_HORIZON' ? GOLDEN_SKY[light] : recipe.sky).map((colour) => mix(colour, tint, cast)) as Brush['sky'];
  const haze = scene === 'GOLDEN_HORIZON' ? mix(recipe.haze, sky[2], 0.6) : mix(recipe.haze, tint, cast * 0.6);
  return {
    light, recipe, sky, haze,
    land: (colour, distance = 0) => mix(mix(colour, recipe.tint, recipe.tintAmount), haze, distance),
  };
}

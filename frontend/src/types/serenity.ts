/**
 * BRD V146 — the settings of the Serenity theme, in the shape the account stores
 * (`SerenitySettings.java`). They are used as they are in the app too, so there
 * is nothing to translate. `accent-wire.test.ts` holds the lists equal to the
 * backend's enums.
 */
export const SERENITY_SCENES = [
  'ALPINE_MEADOW', 'MISTY_FOREST', 'OCEAN_BREEZE', 'CHERRY_BLOSSOM', 'GOLDEN_HORIZON', 'STARRY_NIGHT', 'CLOUD_VALLEY', 'KHMER_SERENITY',
] as const;
export const SERENITY_LIGHTINGS = ['AUTO', 'MORNING', 'DAY', 'SUNSET', 'NIGHT'] as const;
export const SERENITY_ACCENTS = ['OCEAN_BLUE', 'PINE', 'IRIS'] as const;
export const SERENITY_INTENSITIES = ['LOW', 'MEDIUM', 'HIGH'] as const;

export type SerenityScene = (typeof SERENITY_SCENES)[number];
export type SerenityLighting = (typeof SERENITY_LIGHTINGS)[number];
export type SerenityAccent = (typeof SERENITY_ACCENTS)[number];
export type SerenityIntensity = (typeof SERENITY_INTENSITIES)[number];

export type SerenitySettings = {
  scene: SerenityScene;
  lighting: SerenityLighting;
  accent: SerenityAccent;
  glassTransparency: number;
  sidebarTransparency: number;
  blur: number;
  brightness: number;
  saturation: number;
  animationsEnabled: boolean;
  animationIntensity: SerenityIntensity;
  reducedTransparency: boolean;
};

export const DEFAULT_SERENITY: Readonly<SerenitySettings> = {
  scene: 'ALPINE_MEADOW',
  lighting: 'AUTO',
  accent: 'OCEAN_BLUE',
  glassTransparency: 45,
  sidebarTransparency: 40,
  blur: 28,
  brightness: 100,
  saturation: 100,
  animationsEnabled: true,
  animationIntensity: 'LOW',
  reducedTransparency: false,
};

/** Lowest and highest value of each slider; the server refuses anything outside. */
export const SERENITY_RANGES = {
  glassTransparency: [0, 65],
  sidebarTransparency: [0, 65],
  blur: [0, 40],
  brightness: [70, 120],
  saturation: [50, 130],
} as const satisfies Partial<Record<keyof SerenitySettings, readonly [number, number]>>;

export type SerenityRange = keyof typeof SERENITY_RANGES;

/**
 * Settings from the account or the local cache. Nothing stored stays nothing, so
 * the defaults apply without being saved; a value this build does not know
 * becomes its default (BR-33).
 */
export function readSerenity(value: unknown): SerenitySettings | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const raw = value as Record<string, unknown>;
  const choice = <T extends string>(name: keyof SerenitySettings, all: readonly T[]): T =>
    all.find((entry) => entry === raw[name]) ?? DEFAULT_SERENITY[name] as T;
  const within = (name: SerenityRange): number => {
    const [low, high] = SERENITY_RANGES[name];
    const given = raw[name];
    return typeof given === 'number' && Number.isFinite(given) ? Math.min(high, Math.max(low, Math.round(given))) : DEFAULT_SERENITY[name];
  };
  const flag = (name: 'animationsEnabled' | 'reducedTransparency'): boolean => {
    const given = raw[name];
    return typeof given === 'boolean' ? given : DEFAULT_SERENITY[name];
  };
  return {
    scene: choice('scene', SERENITY_SCENES),
    lighting: choice('lighting', SERENITY_LIGHTINGS),
    accent: choice('accent', SERENITY_ACCENTS),
    glassTransparency: within('glassTransparency'),
    sidebarTransparency: within('sidebarTransparency'),
    blur: within('blur'),
    brightness: within('brightness'),
    saturation: within('saturation'),
    animationsEnabled: flag('animationsEnabled'),
    animationIntensity: choice('animationIntensity', SERENITY_INTENSITIES),
    reducedTransparency: flag('reducedTransparency'),
  };
}

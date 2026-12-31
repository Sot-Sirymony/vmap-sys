import type { SerenityIntensity, SerenityScene } from '../../types/serenity';
import { brushFor, type Daylight } from './light';
import { cloud, dice } from './paint';
import { FOCUS } from './scenes';

/**
 * BRD V146 (FR-146-32): what moves in a scene. The durations are those of section
 * 12.1 of the specification; the intensity sets how many things move and how
 * far, never how fast. Places are percent of the picture, so everything stays
 * where the drawing has it on every window.
 */
export type MovingKind = 'cloud' | 'petal' | 'mist' | 'star' | 'water' | 'sunlight';
export type Moving = {
  kind: MovingKind;
  left: number;
  top: number;
  width: number;
  height: number;
  /** Seconds for one round, and how far into it this one starts. */
  seconds: number;
  start: number;
  /** How far it goes: percent of the picture's width, or of its size for the light. */
  far: number;
  colour: string;
  opacity: number;
  /** A drawing, for a cloud. */
  drawing?: string;
};

export const DURATIONS: Record<MovingKind, [number, number]> = {
  cloud: [60, 120], petal: [15, 30], mist: [40, 80], star: [4, 8], water: [12, 20], sunlight: [15, 30],
};

const AMOUNT: Record<SerenityIntensity, number> = { LOW: 1, MEDIUM: 2, HIGH: 3 };

/** The water of a scene, from top to bottom and from left to right, in percent of the picture. */
const WATER: Partial<Record<SerenityScene, { top: number; bottom: number; left: number; right: number }>> = {
  ALPINE_MEADOW: { top: 73.5, bottom: 76, left: 38, right: 62 },
  OCEAN_BREEZE: { top: 60, bottom: 82, left: 18, right: 98 },
  CHERRY_BLOSSOM: { top: 75, bottom: 82, left: 32, right: 68 },
  STARRY_NIGHT: { top: 76, bottom: 87, left: 20, right: 72 },
  KHMER_SERENITY: { top: 84, bottom: 96, left: 4, right: 96 },
};

const MISTY: Partial<Record<SerenityScene, number[]>> = {
  MISTY_FOREST: [50, 60, 72], CLOUD_VALLEY: [58, 68, 80], ALPINE_MEADOW: [54], CHERRY_BLOSSOM: [57],
};

/** One small cloud as a picture of its own. */
function cloudDrawing(roll: () => number, colour: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 90">${cloud(roll, 110, 76, 104, 1).replace('url(#cloud)', colour)}</svg>`;
}

export function movingIn(scene: SerenityScene, light: Daylight, intensity: SerenityIntensity): Moving[] {
  const amount = AMOUNT[intensity];
  const roll = dice(1234 + scene.length * 31);
  const { recipe, haze } = brushFor(scene, light);
  const night = light === 'NIGHT';
  const moving: Moving[] = [];
  const add = (kind: MovingKind, part: Omit<Moving, 'kind' | 'seconds' | 'start'>) => {
    const [short, long] = DURATIONS[kind];
    const seconds = Math.round(short + roll() * (long - short));
    moving.push({ kind, seconds, start: Math.round(roll() * seconds), ...part });
  };
  for (let i = 0; i < 1 + amount; i += 1) {
    const width = 8 + roll() * 7;
    add('cloud', { left: 6 + ((i * 31 + roll() * 12) % 82), top: 5 + roll() * 24, width, height: width * 0.41 * (16 / 9), far: 3 + amount * 4, colour: recipe.cloud, opacity: night ? 0.2 : 0.5, drawing: cloudDrawing(roll, recipe.cloud) });
  }
  if (!night) {
    add('sunlight', { left: (FOCUS[scene].sun / 1600) * 100 - 14, top: (recipe.sunY / 900) * 100 - 25, width: 28, height: 28 * (16 / 9), far: 3 * amount, colour: recipe.sun, opacity: 0.3 });
  }
  if (night || scene === 'STARRY_NIGHT' && (light === 'SUNRISE' || light === 'SUNSET')) {
    for (let i = 0; i < 8 * amount; i += 1) {
      add('star', { left: roll() * 100, top: roll() * 38, width: 0.22, height: 0.22 * (16 / 9), far: 0, colour: '#FFFFFF', opacity: 0.9 });
    }
  }
  if (scene === 'CHERRY_BLOSSOM') {
    for (let i = 0; i < 6 * amount; i += 1) {
      add('petal', { left: 28 + roll() * 72, top: 0, width: 0.75, height: 0.55 * (16 / 9), far: 4 + amount * 4, colour: ['#F7B9CF', '#FBD3DF', '#F19DBB'][i % 3], opacity: night ? 0.45 : 0.85 });
    }
  }
  for (const top of (MISTY[scene] ?? []).slice(0, amount)) {
    add('mist', { left: -15, top, width: 130, height: 13, far: 2 + amount * 3, colour: haze, opacity: night ? 0.3 : 0.55 });
  }
  const water = WATER[scene];
  if (water) {
    for (let i = 0; i < 4 * amount; i += 1) {
      const width = 3 + roll() * 6;
      add('water', { left: water.left + roll() * (water.right - water.left - width), top: water.top + roll() * (water.bottom - water.top), width, height: 0.35, far: 0.5 + amount * 0.6, colour: recipe.sun, opacity: 0.5 });
    }
  }
  return moving;
}

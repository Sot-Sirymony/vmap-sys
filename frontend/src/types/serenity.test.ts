import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DEFAULT_SERENITY, readSerenity, SERENITY_ACCENTS, SERENITY_INTENSITIES, SERENITY_LIGHTINGS, SERENITY_RANGES, SERENITY_SCENES } from './serenity';

const BACKEND = resolve(process.cwd(), '../backend/src/main/java/com/visionmapping/entity');

function javaEnum(name: string) {
  const path = resolve(BACKEND, 'enums', `${name}.java`);
  expect(existsSync(path), path).toBe(true);
  const source = readFileSync(path, 'utf8');
  return source.slice(source.indexOf(`enum ${name}`)).match(/\b[A-Z][A-Z_]+\b/g);
}

describe('Serenity settings (BRD V146, section 7.2)', () => {
  it('offers exactly the choices the account can store', () => {
    expect(javaEnum('SerenityScene')).toEqual([...SERENITY_SCENES]);
    expect(javaEnum('SerenityLighting')).toEqual([...SERENITY_LIGHTINGS]);
    expect(javaEnum('SerenityAccent')).toEqual([...SERENITY_ACCENTS]);
    expect(javaEnum('SerenityIntensity')).toEqual([...SERENITY_INTENSITIES]);
  });

  it('has the ranges the server checks', () => {
    const source = readFileSync(resolve(BACKEND, 'SerenitySettings.java'), 'utf8');
    for (const [name, [low, high]] of Object.entries(SERENITY_RANGES)) {
      expect(source).toContain(`@Min(${low}) @Max(${high}) Integer ${name}`);
    }
  });

  it('says nothing about settings nobody has chosen', () => {
    expect(readSerenity(undefined)).toBeUndefined();
    expect(readSerenity(null)).toBeUndefined();
    expect(readSerenity('ALPINE_MEADOW')).toBeUndefined();
  });

  it('replaces what it does not know with the default and keeps the rest', () => {
    expect(readSerenity({})).toEqual(DEFAULT_SERENITY);
    expect(readSerenity({ scene: 'THE_MOON', lighting: 'NIGHT', blur: 400, brightness: 'x', saturation: 12.4, glassTransparency: 20.4, animationsEnabled: 'yes', reducedTransparency: true }))
      .toEqual({ ...DEFAULT_SERENITY, lighting: 'NIGHT', blur: 40, saturation: 50, glassTransparency: 20, reducedTransparency: true });
  });
});

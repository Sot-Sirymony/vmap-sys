import { tr } from '../i18n/translate';

/**
 * V107 (FR-107-23): the results of both chain checks in the same words. The quick check scores a helpful statement 1 to
 * 5, so few points mean a strong barrier; the full check scores the barrier itself 1 to 10, so many points do.
 * The ranges wait for the content advisor.
 */
export type BarrierStrength = 'LOT' | 'SOME' | 'LITTLE';

export function quickStrength(score: number): BarrierStrength {
  if (score <= 2) return 'LOT';
  return score === 3 ? 'SOME' : 'LITTLE';
}

export function fullStrength(score: number): BarrierStrength {
  if (score >= 8) return 'LOT';
  return score >= 4 ? 'SOME' : 'LITTLE';
}

export function strengthText(strength: BarrierStrength): string {
  if (strength === 'LOT') return tr('Holds you back a lot');
  return strength === 'SOME' ? tr('Holds you back some') : tr('Holds you back a little');
}

/** The score of the full check from which the help lines show (V69, D-69-2). */
export const HARD_RESULT = 9;

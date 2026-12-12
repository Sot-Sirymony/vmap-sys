import { tr } from '../i18n/translate';
import type { ObstacleType } from '../types/vision';

/** D-39-3: one plain line per kind, so the choice needs no knowledge of the method. */
const TYPE_HINTS: Record<ObstacleType, string> = {
  KNOWLEDGE: "You don't know how, or what to do.",
  SKILL: "You know what to do, but can't do it well yet.",
  TIME: "There isn't enough time for it.",
  MONEY: "It needs money you don't have.",
  MOTIVATION: 'You keep putting it off.',
  PARTNER: "It's about someone you work with.",
  SYSTEM: 'A tool, process, rule or access is in the way.',
  DECISION: "You can't choose between options.",
  OTHER: 'Something else.',
};

/**
 * V39, V48 (FR-48-05): the one-line hint for each obstacle kind, shared by
 * Get help and the obstacle form. Translated when shown, so a language
 * change applies at once.
 */
export function obstacleTypeHint(type: ObstacleType): string {
  return tr(TYPE_HINTS[type]);
}

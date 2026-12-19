import {
  obstacleStatusLabels, obstacleTypeLabels, partnerStatusLabels, workStatusLabels,
} from './enumLabels';

/**
 * V71 (FR-71-17): the term list. One English label for each status, obstacle
 * type and stuck action; the Khmer label is its km.ts entry. Today, the Tasks
 * board, the Vision Map, Obstacles, Helpers and Partners take their labels
 * from here (terms.test.ts checks it).
 */

/** FR-71-14: what a blocked task or step offers, in this order. */
export const STUCK_ACTIONS = {
  getHelp: 'Get help',
  breakDown: 'Break into smaller tasks',
  unblock: 'Unblock',
} as const;

export const TERMS = {
  workStatus: workStatusLabels,
  obstacleType: obstacleTypeLabels,
  obstacleStatus: obstacleStatusLabels,
  partnerStatus: partnerStatusLabels,
  stuckAction: STUCK_ACTIONS,
} as const;

/** Every English label in the list. */
export function allTerms(): string[] {
  return Object.values(TERMS).flatMap((group) => Object.values(group));
}

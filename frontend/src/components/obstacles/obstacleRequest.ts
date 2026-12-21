import type { Obstacle, ObstacleRequest } from '../../types/vision';

/** The full update built from a loaded obstacle, for a board move or the V80 closing dialog. Helpers are left out, so they stay. */
export function obstacleRequestFrom(obstacle: Obstacle): ObstacleRequest {
  return {
    relatedDreamId: obstacle.relatedDreamId,
    relatedGoalId: obstacle.relatedGoalId,
    relatedStepId: obstacle.relatedStepId,
    relatedTaskId: obstacle.relatedTaskId,
    title: obstacle.title,
    description: obstacle.description,
    obstacleType: obstacle.obstacleType,
    severity: obstacle.severity,
    letterRank: obstacle.letterRank ?? undefined,
    solution: obstacle.solution,
    rootCause: obstacle.rootCause,
    creativeAlternatives: obstacle.creativeAlternatives,
    conflictIncident: obstacle.conflictIncident,
    conflictCost: obstacle.conflictCost,
    conflictOtherPerspective: obstacle.conflictOtherPerspective,
    conflictLesson: obstacle.conflictLesson,
    conflictPrivateNote: obstacle.conflictPrivateNote,
    conflictNextAction: obstacle.conflictNextAction,
    conflictExpectation: obstacle.conflictExpectation,
    conflictExpectationAgreed: obstacle.conflictExpectationAgreed ?? undefined,
    conflictNoCharacterAttacks: obstacle.conflictNoCharacterAttacks ?? undefined,
    conflictStayedOnIncident: obstacle.conflictStayedOnIncident ?? undefined,
    conflictNoThreatsOrSarcasm: obstacle.conflictNoThreatsOrSarcasm ?? undefined,
    conflictDefinedWinWin: obstacle.conflictDefinedWinWin ?? undefined,
    criticismOverstated: obstacle.criticismOverstated,
    criticismDelivery: obstacle.criticismDelivery,
    criticismSubstance: obstacle.criticismSubstance,
    status: obstacle.status,
  };
}

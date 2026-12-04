import type { Obstacle, ObstacleHelperLink, ObstacleHelperLinkRequest, ObstacleRequest } from '../types/vision';

/** The link as a request sends it: who, how far the help has got, and the note. */
export function helperLinkRequest(link: Pick<ObstacleHelperLink, 'helperId' | 'helpStatus' | 'note'>): ObstacleHelperLinkRequest {
  return { helperId: link.helperId, helpStatus: link.helpStatus, note: link.note?.trim() || null };
}

/**
 * V39: a saved obstacle as a full update request, so one change (such as its
 * helpers) can be saved without losing any other field: an update replaces the
 * whole record. Fields the server sets are left out. As in the obstacle form,
 * a placed obstacle sends no dream or goal, because the server works them out
 * from the step (V17 BL-FR-02).
 */
export function obstacleToRequest(obstacle: Obstacle, helpers: ObstacleHelperLinkRequest[]): ObstacleRequest {
  const {
    id: _id, archived: _archived, expectationReleasedAt: _released, placement: _placement,
    placementExempt: _exempt, anchorArchived: _anchorArchived, helpers: _helpers, ...fields
  } = obstacle;
  const anchored = Boolean(obstacle.relatedStepId || obstacle.relatedTaskId);
  return {
    ...fields,
    relatedDreamId: anchored ? undefined : obstacle.relatedDreamId,
    relatedGoalId: anchored ? undefined : obstacle.relatedGoalId,
    helpers,
  };
}

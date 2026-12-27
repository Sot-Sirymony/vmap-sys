import { apiClient } from './apiClient';

/** V115: moving a goal, step or task to another parent, and undoing it. */
export type MoveKind = 'goal' | 'step' | 'task';
type ServerKind = 'DREAM' | 'GOAL' | 'STEP' | 'TASK';

export type PlanMoveResult = {
  kind: ServerKind;
  id: number;
  parentId: number;
  parentTitle: string;
  /** Its place among its brothers, counted from 1. */
  position: number;
  count: number;
  /** "Starts after" links that were taken away, because both steps must stand under one goal. */
  removedLinks: { stepId: number; title: string; afterStepId: number; afterTitle: string }[];
  /** Set when it ends later than its new parent; its dates stay. */
  later: { date: string; parentDate: string } | null;
  /** What the move changed above it, from the old and the new parent up to the dream. */
  parents: { kind: ServerKind; id: number; title: string; progressBefore: number; progressAfter: number; reopened: boolean }[];
  /** What to send back to undo the move; null after an undo. */
  undo: string | null;
};

export function movePlanItem(token: string, kind: MoveKind, id: number, parentId: number) {
  return apiClient<PlanMoveResult>('/v1/plan-moves', {
    method: 'POST', token, body: JSON.stringify({ kind: kind.toUpperCase(), itemId: id, parentId }),
  });
}

export function undoPlanMove(token: string, undo: string) {
  return apiClient<PlanMoveResult>('/v1/plan-moves/undo', { method: 'POST', token, body: JSON.stringify({ undo }) });
}

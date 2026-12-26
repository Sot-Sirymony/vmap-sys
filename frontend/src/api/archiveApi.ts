import { apiClient } from './apiClient';

/** V102: the kinds of records that are archived and restored together. */
export type ArchivedKind = 'VISION_AREA' | 'DREAM' | 'GOAL' | 'STEP' | 'TASK' | 'PARTNER';

export type ArchivedCounts = { visionAreas: number; dreams: number; goals: number; steps: number; tasks: number; partners: number };

export type ArchivedItem = { kind: ArchivedKind; id: number };

/** One record that a restore brought back, as Undo sends it back. */
export type RestoredRecord = { kind: ArchivedKind; id: number; group?: string | null; reason?: string | null };

export type RestoreImpact = {
  /** The record, what was archived with it, and the archived records above it. */
  comesBack: ArchivedCounts;
  /** Archived records under it that come back only with `includeBelow`. */
  staysBelow: ArchivedCounts;
  /** Archived records under it that the person archived on their own. */
  archivedAlone: ArchivedCounts;
  staysInGroup: ArchivedCounts;
  /** Every record under it, archived or not: what Delete permanently deletes with it. */
  everythingBelow: ArchivedCounts;
  /** Whether to ask about `staysBelow` before restoring. */
  ask: boolean;
};

export type RestoreRequest = { items?: ArchivedItem[]; groups?: string[]; includeBelow?: boolean };

export type RestoreResult = {
  restored: ArchivedCounts;
  /** What of the same groups is still archived, and the groups for "Restore all". */
  stillArchived: ArchivedCounts;
  openGroups: string[];
  records: RestoredRecord[];
};

const PATHS: Record<Exclude<ArchivedKind, 'PARTNER'>, string> = {
  VISION_AREA: '/vision-areas', DREAM: '/dreams', GOAL: '/goals', STEP: '/steps', TASK: '/tasks',
};

export function getRestoreImpact(token: string, kind: Exclude<ArchivedKind, 'PARTNER'>, id: number) {
  return apiClient<RestoreImpact>(`${PATHS[kind]}/${id}/restore-impact`, { token });
}

/** All records in one request: every one comes back, or none. */
export function restoreRecords(token: string, request: RestoreRequest) {
  return apiClient<RestoreResult>('/archive/restore', { method: 'POST', token, body: JSON.stringify(request) });
}

export function undoRestore(token: string, records: RestoredRecord[]) {
  return apiClient<void>('/archive/undo-restore', { method: 'POST', token, body: JSON.stringify({ records }) });
}

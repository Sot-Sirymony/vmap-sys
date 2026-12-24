import { vi } from 'vitest';
import * as archiveApi from '../api/archiveApi';
import type { ArchivedCounts, RestoreImpact, RestoreResult } from '../api/archiveApi';

/** V102: answers of the archive endpoints, for tests that mock `api/archiveApi`. */
export function counts(some: Partial<ArchivedCounts> = {}): ArchivedCounts {
  return { visionAreas: 0, dreams: 0, goals: 0, steps: 0, tasks: 0, partners: 0, ...some };
}

export function anImpact(some: Partial<RestoreImpact> = {}): RestoreImpact {
  return { comesBack: counts(), staysBelow: counts(), archivedAlone: counts(), staysInGroup: counts(), everythingBelow: counts(), ask: false, ...some };
}

export function aRestore(some: Partial<RestoreResult> = {}): RestoreResult {
  return { restored: counts({ tasks: 1 }), stillArchived: counts(), openGroups: [], records: [{ kind: 'TASK', id: 1 }], ...some };
}

/** Restore works, and nothing older is found under any record. */
export function mockArchiveApi() {
  vi.mocked(archiveApi.getRestoreImpact).mockResolvedValue(anImpact());
  vi.mocked(archiveApi.restoreRecords).mockResolvedValue(aRestore());
  vi.mocked(archiveApi.undoRestore).mockResolvedValue(undefined);
}

import { apiClient } from './apiClient';

/** V103: changing named fields of one or many records, and undoing it. */
export type RecordKind = 'TASK' | 'STEP' | 'GOAL' | 'DREAM' | 'OBSTACLE' | 'PARTNER';
export type RecordField = 'STATUS' | 'PRIORITY' | 'SEVERITY' | 'DATE';

/** One field of one record. `from` is the value the person saw; dates are yyyy-MM-dd, null for none. */
export type RecordChange = { kind: RecordKind; id: number; field: RecordField; from: string | null; to: string | null };

export type RecordChangeResult = {
  kind: RecordKind;
  id: number;
  saved: boolean;
  /** The record as saved, or as it is now when the change was refused. */
  record?: unknown;
  /** Other records the server changed with it, such as a step completed by its last task. */
  related?: { kind: RecordKind; id: number; record: unknown }[];
  code?: string | null;
  reason?: string | null;
  current?: string | null;
  suggestion?: string | null;
  warning?: { code: string; stepId: number; date: string } | null;
  /** What to send back to undo this change; null when nothing changed. */
  undo?: string | null;
};

export type RecordChangeAnswers = {
  blockerReason?: string;
  changeNote?: string;
  confirmed?: boolean;
  rootCause?: string;
};

/** FR-103-05: the most records one request may change. */
export const MAX_RECORDS = 100;

export async function applyRecordChanges(token: string, changes: RecordChange[], answers: RecordChangeAnswers = {}): Promise<RecordChangeResult[]> {
  const response = await apiClient<{ results: RecordChangeResult[] }>('/v1/record-changes', {
    method: 'POST', token, body: JSON.stringify({ changes, ...answers, confirmed: answers.confirmed ?? false }),
  });
  return response.results;
}

export async function undoRecordChanges(token: string, entries: string[]): Promise<RecordChangeResult[]> {
  const response = await apiClient<{ results: RecordChangeResult[] }>('/v1/record-changes/undo', {
    method: 'POST', token, body: JSON.stringify({ entries }),
  });
  return response.results;
}

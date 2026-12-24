// V90: many plan changes, approved once and saved in the background. See BRD V90 (FR-90-07 to FR-90-28).

export type PlanBatchState = 'PLANNED' | 'QUEUED' | 'RUNNING' | 'DONE' | 'PARTLY_DONE' | 'CANCELLED' | 'EXPIRED';

export type PlanBatchAction = 'ADD' | 'EDIT' | 'MOVE' | 'SHIFT' | 'ARCHIVE' | 'RESTORE' | 'OTHER';

export type PlanBatchRowState = 'READY' | 'WAITING' | 'RUNNING' | 'RETRYING' | 'DONE' | 'SKIPPED' | 'FAILED' | 'UNTICKED' | 'CANCELLED';

export type PlanBatchFailure = 'TEMPORARY' | 'FIX_INPUT' | 'NOT_ALLOWED' | 'NOT_FOUND' | 'CHANGED';

/** One part of the title, such as ADD 12 STEP. */
export type PlanBatchPart = { action: PlanBatchAction; kind: string; count: number };

/** One change. parentRow is the row of its new parent; parent names one already in the plan. */
export type PlanBatchRow = {
  row: number;
  parentRow: number | null;
  parent: string | null;
  action: PlanBatchAction;
  kind: string;
  title: string | null;
  target: string | null;
  fields: { name: string; before: string | null; after: string | null }[];
  note: string | null;
  state: PlanBatchRowState;
  tries: number;
  failureKind: PlanBatchFailure | null;
  message: string | null;
  code: string | null;
  path: string | null;
  canTick: boolean;
};

export type PlanBatchCounts = {
  total: number; ready: number; open: number; done: number; skipped: number; failed: number; unticked: number; cancelled: number;
};

/** rows is empty in a list. summaryMessageId is the assistant's end message (FR-90-25). */
export type PlanBatch = {
  id: string;
  source: 'ASSISTANT' | 'CONNECTOR';
  title: string;
  parts: PlanBatchPart[];
  state: PlanBatchState;
  createdAt: string;
  expiresAt: string;
  finishedAt: string | null;
  counts: PlanBatchCounts;
  rows: PlanBatchRow[];
  conversationId: number | null;
  summaryMessageId: number | null;
  canRetry: boolean;
  canUndo: boolean;
  undone: boolean;
  maxTries: number;
};

/** FR-90-26: what Undo all put back, and what it could not, with why. */
export type PlanBatchUndone = { undone: number; notUndone: string[]; batch: PlanBatch };

/** FR-90-35: one week in numbers only; every figure is null while too few people ran a batch. */
export type PlanBatchWeek = {
  weekStart: string;
  withheld: boolean;
  batches: number | null;
  items: number | null;
  saved: number | null;
  successRate: number | null;
  failures: Partial<Record<PlanBatchFailure, number>>;
  medianSeconds: number | null;
};

export type PlanBatchMetrics = { minimumPeople: number; weeks: PlanBatchWeek[] };

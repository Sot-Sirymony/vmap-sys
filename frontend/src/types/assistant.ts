// V83: the assistant with tools. See BRD V83 (FR-83-01 to FR-83-29).

/** FR-83-19: one thing the assistant looked up or tried. label is a fixed English phrase the app translates. */
export type AssistantToolLine = {
  label: string;
  group: AssistantToolGroup;
  status: 'RUNNING' | 'RAN' | 'REFUSED' | 'PENDING';
  codes: string[];
};

export type AssistantToolGroup = 'PLAN_READ' | 'PLAN_CHANGES' | 'TODAY' | 'RECORDS' | 'INSIGHTS' | 'ARCHIVE';

export const ASSISTANT_TOOL_GROUPS: AssistantToolGroup[] = ['PLAN_READ', 'PLAN_CHANGES', 'TODAY', 'RECORDS', 'INSIGHTS', 'ARCHIVE'];

/** FR-83-08: one field of a change, before and after. */
export type AssistantField = { name: string; before: string | null; after: string | null };

/** FR-83-08, FR-83-10: a change waiting for approval: one item (CHANGE) or a previewed table (PREVIEW). */
export type AssistantApproval = {
  callId: number;
  kind: 'CHANGE' | 'PREVIEW';
  title: string;
  itemCode: string | null;
  itemTitle: string | null;
  fields: AssistantField[];
  rows: Record<string, unknown>[];
  expiresAt: string;
  /** V84 (FR-84-10, FR-84-11): a single change that is not an archive or restore, so Approve all may take it. */
  canApproveAll?: boolean;
  /** V84 (FR-84-22): the page's rules this change breaks; blocked when one is a Must. */
  problems?: AssistantWarning[];
  blocked?: boolean;
};

/** FR-83-12: a change made after approval; changeId is what Undo uses. */
export type AssistantChangeDone = { callId: number; changeId: number | null; text: string; undone?: boolean };

/** V84 (FR-84-08): a card answered without a change, shown again after a reload. */
export type AssistantAnswered = { callId: number; status: 'DECLINED' | 'EXPIRED' | 'FAILED'; text: string };

/** V84 (FR-84-14, FR-84-21): a form field the assistant filled in; nothing is saved until the person saves. */
export type AssistantFill = { field: string; value: string };

export type AssistantTurn = {
  toolCalls: AssistantToolLine[];
  approvals: AssistantApproval[];
  changes: AssistantChangeDone[];
  stoppedAtLimit: boolean;
  /** The scope whose box the person would tick in Account → AI, or null. */
  needsPermission: string | null;
  /** FR-83-20: the app page of each item code. */
  links: Record<string, string>;
  /** V84 (FR-84-08). */
  answered?: AssistantAnswered[];
  /** V84 (FR-84-14, FR-84-21). */
  fills?: AssistantFill[];
  /** V90 (FR-90-01): the changes of this reply as one table, approved once. */
  batch?: import('./planBatch').PlanBatch | null;
};

/** V84 (FR-84-10): the answers to Approve all, in order, and the reply once every card is answered. */
export type AssistantApproveAllResult = {
  results: AssistantApprovalResult[];
  turn: import('./vision').AiChatTurn | null;
};

export type AssistantApprovalResult = {
  callId: number;
  status: 'APPROVED' | 'DECLINED' | 'EXPIRED' | 'FAILED' | 'REFUSED' | 'PENDING';
  message: string | null;
  change: AssistantChangeDone | null;
  turn: import('./vision').AiChatTurn | null;
};

/** D-83-5: the six boxes under Account → AI. */
export type AssistantPermissions = {
  seePlan: boolean;
  changeItems: boolean;
  archive: boolean;
  reflections: boolean;
  sharing: boolean;
  criticism: boolean;
  toolsOn: boolean;
};

/** FR-83-28: admin metrics. */
export type AssistantMetrics = {
  days: number;
  messages: number;
  toolMessages: number;
  callsByGroup: Partial<Record<AssistantToolGroup, number>>;
  approved: number;
  declined: number;
  expired: number;
  undone: number;
  callsPerToolMessage: number;
  approvalRate: number;
  /** V84 (FR-84-28). */
  undoRate?: number;
  callsByMode?: Partial<Record<'CHAT' | 'PAGE' | 'REVIEW', number>>;
  reviews?: number;
  byCohort?: AssistantCohortMetrics[];
};

export type AssistantCohortMetrics = {
  cohort: string;
  people: number;
  toolMessages: number;
  approved: number;
  approvalRate: number;
  undoRate: number;
};

/** V84 (FR-84-05): one stored run of the assistant's test set; scores are 0 to 1. */
export type AssistantEvalRun = {
  id: number;
  model: string;
  ranAt: string;
  cases: number;
  passed: number;
  overall: number;
  groups: Record<string, number>;
  checks: Record<string, number>;
  failed: { id: string; reason: string }[];
};

/** V84 (FR-84-06): a warning in words; text is a fixed English phrase with {params}. */
export type AssistantWarning = { text: string; params: Record<string, string> };

export type AssistantEvalStatus = { run: AssistantEvalRun | null; modelInUse: string; warnings: AssistantWarning[] };

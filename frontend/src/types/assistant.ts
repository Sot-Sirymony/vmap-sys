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
};

/** FR-83-12: a change made after approval; changeId is what Undo uses. */
export type AssistantChangeDone = { callId: number; changeId: number | null; text: string };

export type AssistantTurn = {
  toolCalls: AssistantToolLine[];
  approvals: AssistantApproval[];
  changes: AssistantChangeDone[];
  stoppedAtLimit: boolean;
  /** The scope whose box the person would tick in Account → AI, or null. */
  needsPermission: string | null;
  /** FR-83-20: the app page of each item code. */
  links: Record<string, string>;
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
};

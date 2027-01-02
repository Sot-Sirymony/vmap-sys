/** V72 (BRD V72.0.0): Sign in with VMS for Claude, and Connected apps. */

/**
 * V72.1: plan.archive lets Claude archive and restore items (FR-72.1-30).
 * V73: reflections lets Claude read and write private reflections (FR-73-23).
 * V74: sharing lets Claude create share links (FR-74-27); criticism adds the criticism log (FR-74-50).
 * V150: situation opens My situation and money (FR-150-01).
 */
export type ConnectorScope =
  | 'plan.read'
  | 'plan.write'
  | 'plan.archive'
  | 'reflections'
  | 'sharing'
  | 'criticism'
  | 'situation'
  | 'offline_access';

export type ConsentRequest = {
  appName: string;
  scopes: ConnectorScope[];
  redirectHost: string;
  expiresAt: string;
  allowed: boolean;
  notAllowedReason: string | null;
};

export type ConnectedApp = {
  id: number;
  appName: string;
  scopes: ConnectorScope[];
  connectedAt: string;
  lastUsedAt: string | null;
};

export type ConnectorChange = {
  /** V72.1: the change's id, for Undo. */
  id: number;
  appName: string;
  tool: string;
  recordKind: string;
  recordId: number;
  recordCode: string | null;
  action: string;
  changedAt: string;
  /** V72.1 (FR-72.1-25): true while Undo can still revert it (7 days, nothing changed since). */
  canUndo: boolean;
  undoneAt: string | null;
  /** Changes applied together from one preview share a batch; Undo reverts all of them. */
  batchId: string | null;
};

/** V72.1: what an Undo reverted. */
export type ConnectorUndone = { changes: number; items: string[]; batch: string | null };

export type ConnectorStatus = {
  available: boolean;
  mcpUrl: string;
  apps: ConnectedApp[];
  recentChanges: ConnectorChange[];
};

/** V73 (FR-73-32): one record kind Claude can reach, for the help page. */
export type ConnectorRecordKind = {
  name: string;
  label: string;
  description: string;
  reflection: boolean;
  canAdd: boolean;
  canChange: boolean;
  canArchive: boolean;
  actions: string[];
};

/** V73 (FR-73-32): what a connected Claude can reach, and what stays out of reach. */
export type ConnectorCoverage = {
  plan: string[];
  records: ConnectorRecordKind[];
  notReachable: string[];
  /** V74 (FR-74-22, 23): resources and templates Claude can attach. */
  resources?: string[];
  /** V74 (FR-74-24, 54): prompt names. */
  prompts?: string[];
  /** V74 (FR-74-57): one section per growth system. */
  growth?: ConnectorGrowthSystem[];
};

/** V74 (FR-74-57): one source requirement and how Claude reaches it. */
export type ConnectorGrowthRow = {
  source: string;
  feature: string;
  reach: 'change' | 'read' | 'out';
  through: string;
  reason: string | null;
};

export type ConnectorGrowthSystem = { name: string; rows: ConnectorGrowthRow[] };

export type ConnectorMode = 'OFF' | 'PILOT' | 'ALL';

export type ConnectorPilotUser = { userId: number; fullName: string | null; email: string };

export type ConnectorAdminSettings = {
  mode: ConnectorMode;
  mcpUrl: string;
  pilotUsers: ConnectorPilotUser[];
};

export type ConnectorClient = {
  id: number;
  clientId: string;
  name: string;
  redirectUris: string[];
  disabled: boolean;
  createdAt: string;
};

export type CreatedConnectorClient = { client: ConnectorClient; clientSecret: string };

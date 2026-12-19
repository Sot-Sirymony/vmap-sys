/** V72 (BRD V72.0.0): Sign in with VMS for Claude, and Connected apps. */

/** V72.1: plan.archive lets Claude archive and restore items (FR-72.1-30). */
export type ConnectorScope = 'plan.read' | 'plan.write' | 'plan.archive' | 'offline_access';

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

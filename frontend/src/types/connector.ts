/** V72 (BRD V72.0.0): Sign in with VMS for Claude, and Connected apps. */

export type ConnectorScope = 'plan.read' | 'plan.write' | 'offline_access';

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
  appName: string;
  tool: string;
  recordKind: string;
  recordId: number;
  recordCode: string | null;
  action: string;
  changedAt: string;
};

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

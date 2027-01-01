import { apiClient } from './apiClient';
import type {
  ConnectorAdminSettings, ConnectorClient, ConnectorMode, ConnectorStatus, ConnectorUndone, ConsentRequest, CreatedConnectorClient,
  ConnectedApp,
  ConnectorCoverage,
} from '../types/connector';

/** V72 (BRD V72.0.0): connect Claude to the plan, and see or end connections. */

export function getConnectorStatus(token: string) {
  return apiClient<ConnectorStatus>('/connector/status', { token });
}

export function getConsentRequest(token: string, key: string) {
  return apiClient<ConsentRequest>(`/connector/requests/${encodeURIComponent(key)}`, { token });
}

export function approveConsentRequest(token: string, key: string, scopes: string[]) {
  return apiClient<{ redirectUrl: string }>(`/connector/requests/${encodeURIComponent(key)}/approve`, {
    method: 'POST', token, body: JSON.stringify({ scopes }),
  });
}

export function denyConsentRequest(token: string, key: string) {
  return apiClient<{ redirectUrl: string }>(`/connector/requests/${encodeURIComponent(key)}/deny`, { method: 'POST', token });
}

/** V72.1 (FR-72.1-31): undo one change made through Claude (a batch as a whole). */
export function undoConnectorChange(token: string, changeId: number) {
  return apiClient<ConnectorUndone>(`/connector/changes/${changeId}/undo`, { method: 'POST', token });
}

export function disconnectApp(token: string, grantId: number) {
  return apiClient<void>(`/connector/grants/${grantId}`, { method: 'DELETE', token });
}

// FR-72-09: admin settings.

export function getConnectorAdminSettings(token: string) {
  return apiClient<ConnectorAdminSettings>('/admin/connector', { token });
}

export function setConnectorMode(token: string, mode: ConnectorMode) {
  return apiClient<ConnectorAdminSettings>('/admin/connector/mode', { method: 'PUT', token, body: JSON.stringify({ mode }) });
}

export function addConnectorPilotUser(token: string, email: string) {
  return apiClient<ConnectorAdminSettings>('/admin/connector/pilot-users', { method: 'POST', token, body: JSON.stringify({ email }) });
}

export function removeConnectorPilotUser(token: string, userId: number) {
  return apiClient<ConnectorAdminSettings>(`/admin/connector/pilot-users/${userId}`, { method: 'DELETE', token });
}

export function getConnectorClients(token: string) {
  return apiClient<ConnectorClient[]>('/admin/connector/clients', { token });
}

export function createConnectorClient(token: string, name: string) {
  return apiClient<CreatedConnectorClient>('/admin/connector/clients', { method: 'POST', token, body: JSON.stringify({ name }) });
}

export function disableConnectorClient(token: string, id: number) {
  return apiClient<ConnectorClient>(`/admin/connector/clients/${id}/disable`, { method: 'POST', token });
}

/** V74 (FR-74-27): stop one connected app creating share links; it keeps its other permissions. */
export function stopCreatingShareLinks(token: string, grantId: number) {
  return apiClient<ConnectedApp>(`/connector/grants/${grantId}/sharing`, { method: 'DELETE', token });
}

/** V150 (FR-150-03): stop sharing My situation and money with one connected app. */
export function stopSharingSituation(token: string, grantId: number) {
  return apiClient<ConnectedApp>(`/connector/grants/${grantId}/situation`, { method: 'DELETE', token });
}

/** V74 (FR-74-50): stop sharing the criticism log with one connected app. */
export function stopSharingCriticism(token: string, grantId: number) {
  return apiClient<ConnectedApp>(`/connector/grants/${grantId}/criticism`, { method: 'DELETE', token });
}

/** V73 (FR-73-27): stop sharing private reflections with one connected app; it keeps its other permissions. */
export function stopSharingReflections(token: string, grantId: number) {
  return apiClient<ConnectedApp>(`/connector/grants/${grantId}/reflections`, { method: 'DELETE', token });
}

/** V73 (FR-73-32): what a connected Claude can reach, for the help page. */
export function getConnectorCoverage(token: string) {
  return apiClient<ConnectorCoverage>('/connector/coverage', { token });
}

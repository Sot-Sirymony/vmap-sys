import { apiClient } from './apiClient';
import type { AssistantApprovalResult, AssistantMetrics, AssistantPermissions } from '../types/assistant';

/** V83 (FR-83-08): Approve one change the assistant asked to make. */
export function approveAssistantChange(token: string, conversationId: number, callId: number, language: string) {
  return apiClient<AssistantApprovalResult>(`/ai/conversations/${conversationId}/approvals/${callId}/approve`, {
    method: 'POST', token, body: JSON.stringify({ language }),
  });
}

/** V83 (FR-83-08): "Not this", with an optional reason. */
export function declineAssistantChange(token: string, conversationId: number, callId: number, reason: string, language: string) {
  return apiClient<AssistantApprovalResult>(`/ai/conversations/${conversationId}/approvals/${callId}/decline`, {
    method: 'POST', token, body: JSON.stringify({ reason: reason.trim() || null, language }),
  });
}

/** V83 (D-83-5): what the assistant may do for me. */
export function getAssistantPermissions(token: string) {
  return apiClient<AssistantPermissions>('/ai/assistant-permissions', { token });
}

export function saveAssistantPermissions(token: string, permissions: Omit<AssistantPermissions, 'toolsOn'>) {
  return apiClient<AssistantPermissions>('/ai/assistant-permissions', { method: 'PUT', token, body: JSON.stringify(permissions) });
}

/** V83 (FR-83-28): how the assistant's tools are used. */
export function getAssistantMetrics(token: string, days = 30) {
  return apiClient<AssistantMetrics>(`/admin/ai/assistant-metrics?days=${days}`, { token });
}

import { apiClient } from './apiClient';
import type { ContactLog, ContactLogRequest } from '../types/vision';

/** V44 (FR-23): one partner's contacts, newest first. */
export function listContactLogs(token: string, partnerId: number) {
  return apiClient<ContactLog[]>(`/contact-logs?partnerId=${partnerId}`, { token });
}

/** V44 (FR-20, FR-21): log a contact; ticked agreed points become tasks. */
export function createContactLog(token: string, request: ContactLogRequest) {
  return apiClient<ContactLog>('/contact-logs', { method: 'POST', token, body: JSON.stringify(request) });
}

/** V44: archive a logged contact. */
export function archiveContactLog(token: string, id: number) {
  return apiClient<void>(`/contact-logs/${id}`, { method: 'DELETE', token });
}

/** V109 (FR-109-16): brings an archived contact back, with its points. */
export function restoreContactLog(token: string, id: number) {
  return apiClient<void>(`/contact-logs/${id}/restore`, { method: 'POST', token });
}

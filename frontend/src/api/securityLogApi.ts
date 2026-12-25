import { apiClient } from './apiClient';
import type { Page } from '../types/vision';

/** V10 (SEC-09-05): one row of the security log. */
export type SecurityEvent = {
  id: number;
  occurredAt: string;
  eventType: string;
  outcome: 'SUCCESS' | 'FAILURE' | 'DENIED';
  actorId: number | null;
  ipAddress: string | null;
  targetType: string | null;
  targetId: number | null;
  detail: string | null;
};

/** V33 (D-33-9): the events are a page in the shared page shape. */
export type SecurityLog = {
  events: Page<SecurityEvent>;
  recentAlerts: string[];
  /** V104 (D-104-6): only for someone who may view users; a number without a name is a deleted account. */
  accountNames?: Record<string, string> | null;
};

export type SecurityLogFilter = {
  /** One kind of event, or all the kinds of a topic. */
  types?: string[];
  outcome?: string;
  accountId?: string;
  from?: string;
  to?: string;
};

/** Admins only. Read-only: the log cannot be changed through the API. */
export function getSecurityLog(token: string, filter: SecurityLogFilter, page: number) {
  const params = new URLSearchParams({ page: String(page), size: '50' });
  filter.types?.forEach((type) => params.append('type', type));
  for (const key of ['outcome', 'accountId', 'from', 'to'] as const) {
    if (filter[key]) params.set(key, filter[key]);
  }
  return apiClient<SecurityLog>(`/admin/security-events?${params.toString()}`, { token });
}

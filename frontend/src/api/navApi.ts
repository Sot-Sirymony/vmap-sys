import { apiClient } from './apiClient';
import type { SidebarChoices } from '../components/layout/nav-items';

/** V77 (FR-77-13): counts only, for the sidebar's signals. */
export type NavAttention = {
  today: number;
  blockingObstacles: number;
  followUpsDue: number;
  weeklyReviewDue: boolean;
  monthlyReviewDue: boolean;
  /** V104 (FR-104-10): open wellbeing alerts for a coach. */
  openAlerts?: number;
};

export function getSidebarChoices(token: string) {
  return apiClient<SidebarChoices>('/nav/preferences', { token });
}

export function saveSidebarChoices(token: string, choices: SidebarChoices) {
  return apiClient<SidebarChoices>('/nav/preferences', { token, method: 'PUT', body: JSON.stringify(choices) });
}

/** V126 (FR-126-10): show or hide the sidebar, saved to the account. */
export function saveSidebarVisibility(token: string, hidden: boolean) {
  return apiClient<{ hidden: boolean }>('/nav/visibility', { token, method: 'PUT', body: JSON.stringify({ hidden }) });
}

export function getNavAttention(token: string) {
  return apiClient<NavAttention>('/nav/attention', { token });
}
